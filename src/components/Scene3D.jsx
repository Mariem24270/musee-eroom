import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, CanvasTexture, Color, NormalBlending, MathUtils, Object3D, SRGBColorSpace, Vector3 } from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { SALLES } from '../salles'
import { useTheme } from '../hooks/useTheme'
import { pageMetrics } from '../hooks/usePageMetrics'

/*
 * Scène unique pour toute la visite (un seul contexte WebGL).
 * Tout est procédural : aucun modèle, aucune texture téléchargée. Les halos sont
 * dessinés une fois dans un <canvas> de 64 px, en mémoire.
 * Plus le souvenir s'efface (plein → essentiel), plus la scène se dépouille.
 * La scène suit le thème clair / sombre du site (fond, brume, éclairage, matériaux).
 */

const PALETTES = {
  light: {
    or: '#a6792e', // or patiné, lisible sur fond clair
    fond: { plein: '#f4f1ea', epure: '#f2efe8', filaire: '#f0eee9', essentiel: '#f7f6f3' },
    socle: '#e7e1d6',
    colonne: '#ddd6c9',
    sol: '#ebe6dc',
    grille: '#c9c0b0',
    ciel: ['#fffaf0', '#d8cfc0'],
    lumiere: 1,
    halo: 1,
    blending: NormalBlending,
  },
  dark: {
    or: '#d6ad62', // or plus clair, lisible sur fond anthracite
    fond: { plein: '#0d1119', epure: '#0f121a', filaire: '#0b0e15', essentiel: '#11141c' },
    socle: '#252a35',
    colonne: '#262b36',
    sol: '#141821',
    grille: '#2b3140',
    ciel: ['#8fa3c8', '#1a1d26'],
    lumiere: 0.75,
    halo: 1.25,
    blending: AdditiveBlending, // les halos s'ajoutent à la lumière : effet lumineux sur fond sombre
  },
}
const Palette = createContext(PALETTES.light)
const usePalette = () => useContext(Palette)

const AMBIANCE = {
  plein: { brume: [13, 36], detail: 1, halo: 0.5, colonnes: true, sol: true, grille: 0.2, anneaux: 0.28 },
  epure: { brume: [12, 32], detail: 0.55, halo: 0.32, colonnes: true, sol: true, grille: 0.14, anneaux: 0.18 },
  filaire: { brume: [16, 42], detail: 0.35, halo: 0.16, colonnes: false, sol: false, grille: 0.1, anneaux: 0.12 },
  essentiel: { brume: [16, 40], detail: 0.2, halo: 0.08, colonnes: false, sol: false, grille: 0, anneaux: 0.07 },
}

/** En mode sombre, éclaircit les couleurs trop foncées pour qu'elles restent lisibles. */
const cacheTeintes = new Map()
function lisible(couleur, pal) {
  if (pal === PALETTES.light) return couleur
  if (!cacheTeintes.has(couleur)) {
    const c = new Color(couleur)
    const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
    cacheTeintes.set(couleur, l < 0.3 ? '#' + c.lerp(new Color('#ffffff'), 0.45).getHexString() : couleur)
  }
  return cacheTeintes.get(couleur)
}
const POSE = { camera: new Vector3(0, 3.8, 11.5), cible: new Vector3(0, 1.6, -2.5) }
const ELAN = { camera: new Vector3(0, 2.4, 7), cible: new Vector3(0, 1.2, 0) }

const moinsDeMouvement = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

let textureHalo = null
function halo() {
  if (textureHalo) return textureHalo
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  const d = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  d.addColorStop(0, 'rgba(255,255,255,1)')
  d.addColorStop(0.2, 'rgba(255,255,255,0.45)')
  d.addColorStop(0.55, 'rgba(255,255,255,0.08)')
  d.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = d
  g.fillRect(0, 0, 64, 64)
  textureHalo = new CanvasTexture(c)
  textureHalo.colorSpace = SRGBColorSpace
  return textureHalo
}

const lumineux = (pal) => ({ transparent: true, depthWrite: false, blending: pal.blending, toneMapped: false })

function Halo({ couleur, taille, opacite, position = [0, 0, 0] }) {
  const pal = usePalette()
  if (opacite <= 0) return null
  return (
    <sprite position={position} scale={[taille, taille, 1]}>
      <spriteMaterial key={pal.blending} map={halo()} color={couleur} opacity={Math.min(1, opacite * pal.halo)} {...lumineux(pal)} />
    </sprite>
  )
}

function FlaqueDeLumiere({ couleur, rayon, opacite, position }) {
  const pal = usePalette()
  if (opacite <= 0) return null
  return (
    <mesh rotation-x={-Math.PI / 2} position={position}>
      <planeGeometry args={[rayon * 2, rayon * 2]} />
      <meshBasicMaterial key={pal.blending} map={halo()} color={couleur} opacity={Math.min(1, opacite * pal.halo)} {...lumineux(pal)} />
    </mesh>
  )
}

function Geometrie({ forme, detail }) {
  const d = (n, min = 3) => Math.max(min, Math.round(n * detail))
  switch (forme) {
    case 'tore':
      return <torusGeometry args={[0.85, 0.32, d(20), d(64)]} />
    case 'anneau':
      return <torusGeometry args={[1, 0.07, d(10), d(80)]} />
    case 'cube':
      return <boxGeometry args={[1.25, 1.25, 1.25]} />
    case 'cone':
      return <coneGeometry args={[0.9, 1.7, d(40)]} />
    case 'cylindre':
      return <cylinderGeometry args={[0.7, 0.7, 1.5, d(40)]} />
    case 'octaedre':
      return <octahedronGeometry args={[1.1, 0]} />
    case 'icosaedre':
      return <icosahedronGeometry args={[1.1, 0]} />
    case 'noeud':
      return <torusKnotGeometry args={[0.72, 0.22, d(160, 24), d(20)]} />
    default:
      return <sphereGeometry args={[1, d(40, 6), d(28, 4)]} />
  }
}

function Materiau({ rendu, couleur, actif }) {
  if (rendu === 'plein')
    return (
      <meshStandardMaterial
        color={couleur}
        roughness={0.28}
        metalness={0.35}
        emissive={couleur}
        emissiveIntensity={actif ? 0.5 : 0.1}
      />
    )
  if (rendu === 'epure')
    return <meshLambertMaterial color={couleur} emissive={couleur} emissiveIntensity={actif ? 0.35 : 0.04} />
  const opacite = rendu === 'essentiel' ? (actif ? 0.95 : 0.45) : actif ? 1 : 0.75
  return <meshBasicMaterial color={couleur} wireframe transparent opacity={opacite} />
}

function Oeuvre({ o: brut, rendu, amb, anime, actif, onChoisir, onSurvol }) {
  const pal = usePalette()
  const o = { ...brut, couleur: lisible(brut.couleur, pal) }
  const ref = useRef()
  const [survol, setSurvol] = useState(false)
  const vitesse = useRef(anime ? 0.35 : 0)
  const eveil = survol || actif

  // Survol : la rotation accélère et l'objet grandit en douceur (amortissement exponentiel).
  // En mode « demand », on ne redemande une image que tant que le mouvement n'est pas fini.
  useFrame((state, dt) => {
    const m = ref.current
    if (!m) return
    const d = Math.min(dt, 0.05)
    vitesse.current = MathUtils.damp(vitesse.current, eveil ? 1.6 : anime ? 0.35 : 0, 4, d)
    m.rotation.y += vitesse.current * d
    m.rotation.x += vitesse.current * 0.25 * d
    const cible = o.taille * (eveil ? 1.18 : 1)
    m.scale.setScalar(MathUtils.damp(m.scale.x, cible, 8, d))
    if (anime) m.position.y = Math.sin(state.clock.elapsedTime * 0.8 + o.pos[0]) * 0.07
    else if (vitesse.current > 0.01 || Math.abs(m.scale.x - cible) > 0.002) state.invalidate()
  })

  const hauteurSocle = Math.max(0.2, o.pos[1] - 0.95)
  const sol = -o.pos[1]
  return (
    <group position={o.pos}>
      {(rendu === 'plein' || rendu === 'epure') && (
        <>
          <mesh position={[0, sol + hauteurSocle / 2, 0]}>
            <cylinderGeometry args={[0.5, 0.6, hauteurSocle, rendu === 'plein' ? 32 : 10]} />
            {rendu === 'plein' ? (
              <meshStandardMaterial color={pal.socle} roughness={0.6} metalness={0.05} />
            ) : (
              <meshLambertMaterial color={pal.socle} />
            )}
          </mesh>
          <mesh position={[0, sol + hauteurSocle + 0.01, 0]} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[0.44, 0.5, 40]} />
            <meshBasicMaterial color={pal.or} transparent opacity={0.55} />
          </mesh>
        </>
      )}
      <FlaqueDeLumiere couleur={o.couleur} rayon={1.6} opacite={amb.halo * (eveil ? 1.2 : 0.7)} position={[0, sol + 0.02, 0]} />
      <Halo couleur={o.couleur} taille={2.8} opacite={amb.halo * (eveil ? 1.6 : 1)} />
      <mesh
        ref={ref}
        scale={o.taille}
        onClick={(e) => {
          e.stopPropagation()
          onChoisir()
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setSurvol(true)
          onSurvol(`${o.annee} · ${o.nom}`)
        }}
        onPointerOut={() => {
          setSurvol(false)
          onSurvol(null)
        }}
      >
        <Geometrie forme={o.forme} detail={amb.detail} />
        <Materiau rendu={rendu} couleur={o.couleur} actif={eveil} />
      </mesh>
    </group>
  )
}

function Portail({ cible, position, onAller, onSurvol, amb }) {
  const pal = usePalette()
  const couleur = lisible(cible.couleur, pal)
  const ref = useRef()
  const [survol, setSurvol] = useState(false)
  useFrame((state, dt) => {
    if (!ref.current) return
    const s = survol ? 1.12 : 1
    ref.current.scale.setScalar(MathUtils.damp(ref.current.scale.x, s, 8, Math.min(dt, 0.05)))
    if (Math.abs(ref.current.scale.x - s) > 0.002) state.invalidate()
  })
  return (
    <group
      ref={ref}
      position={position}
      onClick={(e) => {
        e.stopPropagation()
        onAller(cible.chemin)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        setSurvol(true)
        onSurvol(`Portail vers ${cible.id === 1 ? 'le Hall' : 'la salle ' + cible.id} · ${cible.titre} · ${cible.periode}`)
      }}
      onPointerOut={() => {
        setSurvol(false)
        onSurvol(null)
      }}
    >
      <Halo couleur={couleur} taille={4.2} opacite={(survol ? 0.5 : 0.22) * (amb.halo > 0.1 ? 1 : 0.6)} />
      <mesh>
        <torusGeometry args={[1.05, 0.045, 8, 64]} />
        <meshBasicMaterial color={couleur} toneMapped={false} />
      </mesh>
      <mesh>
        <circleGeometry args={[1, 40]} />
        <meshBasicMaterial color={couleur} transparent opacity={survol ? 0.22 : 0.06} depthWrite={false} />
      </mesh>
      {/* Autant de points que le numéro de la salle : repère sans texte ni police à télécharger */}
      {Array.from({ length: cible.id }, (_, i) => (
        <mesh key={i} position={[(i - (cible.id - 1) / 2) * 0.3, -1.45, 0]}>
          <sphereGeometry args={[0.07, 8, 6]} />
          <meshBasicMaterial color={couleur} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

function Constellation({ points, couleur }) {
  const pal = usePalette()
  const positions = useMemo(() => Float32Array.from(points.flatMap((p) => p.slice(0, 3))), [points])
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial key={pal.blending} map={halo()} color={lisible(couleur, pal)} size={0.45} sizeAttenuation {...lumineux(pal)} />
    </points>
  )
}

function Etabli({ points, couleur, rendu }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const o = new Object3D()
    points.forEach(([x, y, z, s], i) => {
      o.position.set(x, y, z)
      o.rotation.set(0, x * z, 0)
      o.scale.setScalar(s)
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [points])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, points.length]}>
      <boxGeometry />
      {rendu === 'plein' ? (
        <meshStandardMaterial color={couleur} roughness={0.6} metalness={0.2} />
      ) : (
        <meshLambertMaterial color={couleur} />
      )}
    </instancedMesh>
  )
}

/** Colonnade en arc au fond de la galerie (instanciée : 2 appels de dessin). */
function Colonnade({ rendu }) {
  const pal = usePalette()
  const fut = useRef()
  const chapiteau = useRef()
  const n = 14
  useLayoutEffect(() => {
    const o = new Object3D()
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * 2.6
      const x = Math.sin(a) * 15
      const z = -Math.cos(a) * 15 + 1
      o.position.set(x, 3.5, z)
      o.scale.set(0.32, 7, 0.32)
      o.updateMatrix()
      fut.current.setMatrixAt(i, o.matrix)
      o.position.set(x, 7.05, z)
      o.scale.set(0.5, 0.1, 0.5)
      o.updateMatrix()
      chapiteau.current.setMatrixAt(i, o.matrix)
    }
    fut.current.instanceMatrix.needsUpdate = true
    chapiteau.current.instanceMatrix.needsUpdate = true
  }, [])
  return (
    <>
      <instancedMesh ref={fut} args={[undefined, undefined, n]}>
        <boxGeometry />
        {rendu === 'plein' ? <meshStandardMaterial color={pal.colonne} roughness={0.8} /> : <meshLambertMaterial color={pal.colonne} />}
      </instancedMesh>
      <instancedMesh ref={chapiteau} args={[undefined, undefined, n]}>
        <boxGeometry />
        <meshBasicMaterial color={pal.or} transparent opacity={0.6} />
      </instancedMesh>
    </>
  )
}

function Sol({ amb }) {
  const pal = usePalette()
  return (
    <group>
      {amb.sol && (
        <mesh rotation-x={-Math.PI / 2}>
          <circleGeometry args={[24, 64]} />
          <meshStandardMaterial color={pal.sol} roughness={0.95} metalness={0} />
        </mesh>
      )}
      {amb.grille > 0 && (
        <gridHelper
          key={pal.grille}
          args={[48, 48, pal.or, pal.grille]}
          position={[0, 0.01, 0]}
          material-transparent
          material-opacity={amb.grille}
          material-depthWrite={false}
        />
      )}
      {[3.5, 7, 10.5].map((r) => (
        <mesh key={r} rotation-x={-Math.PI / 2} position={[0, 0.02, -2]}>
          <ringGeometry args={[r - 0.012, r + 0.012, 128]} />
          <meshBasicMaterial color={pal.or} transparent opacity={amb.anneaux} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

function Sculpture({ elements, anime }) {
  const pal = usePalette()
  const refs = useRef([])
  useFrame((_, dt) => {
    if (!anime) return
    refs.current.forEach((m, i) => {
      if (!m) return
      m.rotation.x += dt * (0.2 + i * 0.15)
      m.rotation.y += dt * (0.3 - i * 0.08)
    })
  })
  return (
    <>
      <Halo couleur={pal.or} taille={9} opacite={0.35} position={[0, 1.6, -0.5]} />
      <FlaqueDeLumiere couleur={pal.or} rayon={4.5} opacite={0.35} position={[0, 0.02, 0]} />
      {elements.map((el, i) => (
        <mesh key={i} ref={(m) => (refs.current[i] = m)} position={el.pos} scale={el.taille}>
          <Geometrie forme={el.forme} detail={1} />
          <meshStandardMaterial color={el.couleur} roughness={0.25} metalness={0.45} emissive={el.couleur} emissiveIntensity={0.14} />
        </mesh>
      ))}
    </>
  )
}

function Eclairage({ rendu }) {
  const pal = usePalette()
  const k = pal.lumiere
  if (rendu === 'plein')
    return (
      <>
        <hemisphereLight args={[...pal.ciel, 1.1 * k]} />
        <directionalLight position={[6, 10, 6]} intensity={1.7 * k} color="#ffdcae" />
        <directionalLight position={[-8, 6, -10]} intensity={0.6 / k} color="#9cb8ff" />
        <pointLight position={[0, 5, -1]} intensity={12 / k} distance={24} color="#ffe2b8" />
      </>
    )
  if (rendu === 'epure')
    return (
      <>
        <hemisphereLight args={[...pal.ciel, 1.2 * k]} />
        <directionalLight position={[4, 8, 5]} intensity={1.1} color="#ffe7c7" />
      </>
    )
  return null // filaire / essentiel : matériaux non éclairés, aucun calcul de lumière
}

/** OrbitControls + travelling d'entrée à chaque changement de salle. */
function Camera({ salleId, amorti, travelling }) {
  const { camera, gl, invalidate, size } = useThree()
  const ctrl = useRef(null)
  const anim = useRef(null)

  // Le cartel occupe la gauche de l'écran : on décale le centre optique vers la droite
  // (setViewOffset) au lieu de déplacer la caméra, ce qui garde la perspective intacte.
  useEffect(() => {
    const decalage = size.width > 760 ? Math.min(220, size.width * 0.15) : 0
    camera.setViewOffset(size.width, size.height, -decalage, 0, size.width, size.height)
    camera.updateProjectionMatrix()
    invalidate()
    return () => camera.clearViewOffset()
  }, [camera, size.width, size.height, invalidate])

  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement)
    c.target.copy(POSE.cible)
    c.enablePan = false
    c.minDistance = 4
    c.maxDistance = 18
    c.maxPolarAngle = Math.PI * 0.49
    c.addEventListener('change', invalidate)
    ctrl.current = c
    return () => {
      c.removeEventListener('change', invalidate)
      c.dispose()
    }
  }, [camera, gl, invalidate])

  useEffect(() => {
    if (ctrl.current) ctrl.current.enableDamping = amorti
  }, [amorti])

  useEffect(() => {
    const c = ctrl.current
    if (!c) return
    if (!travelling) {
      camera.position.copy(POSE.camera)
      c.target.copy(POSE.cible)
      c.update()
      invalidate()
      return
    }
    anim.current = {
      t: 0,
      de: POSE.camera.clone().add(ELAN.camera),
      deCible: POSE.cible.clone().add(ELAN.cible),
    }
    c.enabled = false
    invalidate()
  }, [salleId, travelling, camera, invalidate])

  useFrame((state, dt) => {
    const c = ctrl.current
    if (!c) return
    const a = anim.current
    if (a) {
      a.t = Math.min(1, a.t + Math.min(dt, 0.05) / 1.4)
      const e = 1 - Math.pow(1 - a.t, 3) // ease-out cubique
      camera.position.lerpVectors(a.de, POSE.camera, e)
      c.target.lerpVectors(a.deCible, POSE.cible, e)
      if (a.t >= 1) {
        anim.current = null
        c.enabled = true
      }
      state.invalidate()
    }
    c.update()
  })
  return null
}

/** En frameloop « demand », redessine l'image quand le thème change. */
function Invalider({ cle }) {
  const { invalidate } = useThree()
  useEffect(() => invalidate(), [cle, invalidate])
  return null
}

/**
 * Mémoire occupée par la scène 3D rendue : tampons des géométries (positions, normales,
 * UV, index), matrices d'instances et textures générées (largeur × hauteur × 4 octets).
 * Envoyée au popup « Poids réel de la page » une fois la salle affichée.
 */
function octetsScene(scene) {
  const vus = new Set()
  let octets = 0
  const ajouter = (tampon) => {
    if (tampon && !vus.has(tampon)) {
      vus.add(tampon)
      octets += tampon.byteLength
    }
  }
  scene.traverse((o) => {
    const g = o.geometry
    if (g) {
      Object.values(g.attributes).forEach((a) => ajouter(a.array))
      ajouter(g.index?.array)
    }
    ajouter(o.instanceMatrix?.array)
    ;[].concat(o.material ?? []).forEach((m) => {
      const img = m.map?.image
      if (img && !vus.has(img)) {
        vus.add(img)
        octets += (img.width || 0) * (img.height || 0) * 4
      }
    })
  })
  return octets
}

function MesureScene({ salleId, cle }) {
  const { scene } = useThree()
  useEffect(() => {
    const t = setTimeout(() => pageMetrics.noterRendu(salleId, octetsScene(scene)), 400)
    return () => clearTimeout(t)
  }, [salleId, cle, scene])
  return null
}

function positionsPortails(n) {
  return Array.from({ length: n }, (_, i) => {
    const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * 1.3
    return [Math.sin(a) * 11, 5.6, -Math.cos(a) * 11 + 1]
  })
}

export default function Scene3D({ salleId, donnees, selection, onSelection, onAller, onSurvol }) {
  const [theme] = useTheme()
  const pal = PALETTES[theme]
  const rendu = salleId === 1 ? 'plein' : (donnees?.rendu ?? 'essentiel')
  const amb = AMBIANCE[rendu]
  const fond = pal.fond[rendu]
  const calme = moinsDeMouvement()
  // Éco-conception : les salles filaires / essentielles ne redessinent l'image que
  // lorsque quelque chose bouge (frameloop « demand »).
  const anime = (rendu === 'plein' || rendu === 'epure') && !calme
  const autres = SALLES.filter((s) => s.id !== salleId)
  const pos = positionsPortails(autres.length)

  return (
    <Canvas
      className="scene"
      dpr={[1, 1.5]}
      frameloop={anime ? 'always' : 'demand'}
      camera={{ position: POSE.camera.toArray(), fov: 50 }}
      gl={{ antialias: true, powerPreference: 'low-power' }}
      onPointerMissed={() => onSelection(null)}
    >
      <Palette.Provider value={pal}>
      <color attach="background" args={[fond]} />
      <fog attach="fog" args={[fond, ...amb.brume]} />
      <Invalider cle={theme} />
      <MesureScene salleId={salleId} cle={`${donnees?.id}-${donnees?.rendu}-${theme}`} />
      <Eclairage rendu={rendu} />
      <Camera salleId={salleId} amorti={anime} travelling={!calme} />

      <Sol amb={amb} />
      {amb.colonnes && <Colonnade rendu={rendu} />}

      {salleId === 1 && <Sculpture elements={donnees?.sculpture ?? []} anime={anime} />}

      {donnees?.decor &&
        (donnees.id !== 3 ? (
          <Constellation key={donnees.rendu} points={donnees.decor} couleur={donnees.couleur} />
        ) : (
          <Etabli key={donnees.rendu} points={donnees.decor} couleur={donnees.couleur} rendu={rendu} />
        ))}

      {salleId !== 1 &&
        donnees?.oeuvres?.map((o, i) => (
          <Oeuvre
            key={`${donnees.id}-${i}`}
            o={o}
            rendu={rendu}
            amb={amb}
            anime={anime}
            actif={selection === i}
            onChoisir={() => onSelection(i)}
            onSurvol={onSurvol}
          />
        ))}

      {autres.map((s, i) => (
        <Portail key={s.id} cible={s} position={pos[i]} amb={amb} onAller={onAller} onSurvol={onSurvol} />
      ))}
      </Palette.Provider>
    </Canvas>
  )
}
