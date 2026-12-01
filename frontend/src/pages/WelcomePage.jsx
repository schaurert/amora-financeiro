import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowRight,
  faHeart,
  faLeaf,
  faStar,
} from '@fortawesome/free-solid-svg-icons';
import ApiConnectionStatus from '../components/ApiConnectionStatus.jsx';

export default function WelcomePage() {
  return (
    <main className="welcome-shell">
      <header className="topbar">
        <a className="brand" href="#inicio" aria-label="Amora, início">
          <span className="brand-mark" aria-hidden="true">
            <FontAwesomeIcon icon={faHeart} />
          </span>
          <span>amora</span>
        </a>
        <ApiConnectionStatus />
      </header>

      <section className="welcome-card" id="inicio" aria-labelledby="welcome-title">
        <div className="welcome-copy">
          <span className="eyebrow">
            <FontAwesomeIcon icon={faStar} aria-hidden="true" />
            Um novo jeito de cuidar de você
          </span>
          <h1 id="welcome-title">
            Sua vida financeira,
            <br />
            <span>no seu ritmo.</span>
          </h1>
          <p className="welcome-description">
            Um espaço acolhedor para organizar seus planos e construir uma
            relação mais leve com o seu dinheiro.
          </p>
          <a className="welcome-link" href="#sobre">
            Conheça seu novo espaço
            <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" />
          </a>
        </div>

        <div className="welcome-art" aria-hidden="true">
          <div className="art-orbit art-orbit--outer" />
          <div className="art-orbit art-orbit--inner" />
          <div className="art-flower">
            <span className="flower-petal flower-petal--one" />
            <span className="flower-petal flower-petal--two" />
            <span className="flower-petal flower-petal--three" />
            <span className="flower-petal flower-petal--four" />
            <span className="flower-center" />
          </div>
          <div className="art-note">
            <FontAwesomeIcon icon={faLeaf} />
            <span>Florescer leva tempo</span>
          </div>
          <span className="art-sparkle art-sparkle--one">✳</span>
          <span className="art-sparkle art-sparkle--two">✦</span>
        </div>
      </section>

      <footer className="welcome-footer" id="sobre">
        <span>Feito para acompanhar você, etapa por etapa.</span>
        <span className="footer-dot" aria-hidden="true">·</span>
        <span>Com carinho, amora.</span>
      </footer>
    </main>
  );
}
