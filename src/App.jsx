import { useCallback, useState } from 'react'
import { HashRouter, Navigate, useMatch, useNavigate } from 'react-router-dom'
import Scene3D from './components/Scene3D'
import Cartel from './components/Cartel'
import Navigation from './components/Navigation'
import EroomHUD from './components/EroomHUD'
import PoidsPopup from './components/PoidsPopup'
import { useSalleData } from './hooks/useSalleData'

function Musee() {
  const navigate = useNavigate()
  const accueil = useMatch('/')
  const match = useMatch('/salle/:id')
  const id = accueil ? 1 : Number(match?.params.id)
  const valide = id >= 1 && id <= 5

  // Une seule scène 3D (un seul contexte WebGL) pour toute la visite :
  // seul le contenu change quand la route change.
  const { donnees, erreur } = useSalleData(valide ? id : 1)
  const [selection, setSelection] = useState({ id, index: null })
  const [survol, setSurvol] = useState(null)
  const index = selection.id === id ? selection.index : null

  // Journal EROOM et carte « Poids réel » : un seul déplié à la fois, pour qu'ils ne
  // débordent jamais de l'écran (la pastille, elle, reste toujours visible).
  const [panneau, setPanneau] = useState(null) // null | 'journal' | 'poids'
  const basculerJournal = useCallback(() => setPanneau((p) => (p === 'journal' ? null : 'journal')), [])
  const ouvrirPoids = useCallback(() => setPanneau('poids'), [])
  const fermerPoids = useCallback(() => setPanneau(null), [])

  const choisir = useCallback((i) => setSelection({ id, index: i }), [id])
  const aller = useCallback(
    (chemin) => {
      setSurvol(null)
      document.body.style.cursor = ''
      navigate(chemin)
    },
    [navigate],
  )
  const survoler = useCallback((texte) => {
    setSurvol(texte)
    document.body.style.cursor = texte ? 'pointer' : ''
  }, [])

  if (!valide) return <Navigate to="/" replace />

  return (
    <>
      <Scene3D salleId={id} donnees={donnees} selection={index} onSelection={choisir} onAller={aller} onSurvol={survoler} />
      <div className="vignette" aria-hidden="true" />
      <Navigation />
      {survol && <div className="survol verre" role="status">{survol}</div>}
      <Cartel salleId={id} donnees={donnees} erreur={erreur} selection={index} onSelection={choisir} />

      {/* Pile du bas : la pastille / carte « Poids réel » est posée AU-DESSUS de la barre EROOM,
          alignée à droite. Elles sont dans le même conteneur : elles ne se chevauchent jamais. */}
      <div className="pile-bas">
        <PoidsPopup ouvert={panneau === 'poids'} onOuvrir={ouvrirPoids} onFermer={fermerPoids} />
        <EroomHUD ouvert={panneau === 'journal'} onBasculer={basculerJournal} />
      </div>
    </>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Musee />
    </HashRouter>
  )
}
