import React, { useEffect, useState } from 'react';
import './App.css';
import heroArt from './images/hero.webp';
import shieldArt from './images/shield.webp';
import serversArt from './images/servers.webp';

const nginxLogo = `${process.env.PUBLIC_URL}/images/nginx.svg`;
const nodeLogo = `${process.env.PUBLIC_URL}/images/node.svg`;
const githubLogo = `${process.env.PUBLIC_URL}/images/github.svg`;

const ICONS = {
  prompt: <path d="m6 6 7 6-7 6M14 18h5" />,
  rocket: <path d="M9 15c0-6 4-11 11-12 0 7-5 11-11 12Zm0 0-3-3H3l4-5h4m-2 8 3 3v3l5-4v-4M5 16l-2 5 5-2" />,
  play: <path className="solid" d="M7 4v16l13-8z" />,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  bolt: <path className="solid" d="M13 2 5 14h6l-1 8 9-13h-7z" />,
  box: <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zm0 9v9m0-9 8-4.5M12 12 4 7.5" />,
  check: <path d="m5 12.5 5 5L19 7" />,
  shield: <><path className="solid" d="M12 2 4 5v7c0 5 3.5 8 8 10 4.5-2 8-5 8-10V5z" /><path className="knock" d="m8 12 3 3 5-6" /></>,
  lock: <><path d="M8 11V7a4 4 0 0 1 8 0v4" /><rect className="solid" x="4" y="10" width="16" height="11" rx="2" /><path className="knock" d="M12 14v3" /></>,
  monitor: <><rect className="solid" x="3" y="4" width="18" height="13" rx="2" /><path d="M12 17v4m-4 0h8" /></>,
  database: <><rect className="solid" x="4" y="3" width="16" height="5" rx="2" /><rect className="solid" x="4" y="10" width="16" height="5" rx="2" /><rect className="solid" x="4" y="17" width="16" height="5" rx="2" /><path className="knock" d="M8 5.5h.01M8 12.5h.01M8 19.5h.01" /></>,
  copy: <><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2" /></>,
  heart: <path className="solid" d="M12 21C5 16 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 8-10 13Z" />,
};

function Icon({ name }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>;
}

const STAGES = [
  {
    name: 'Push',
    icon: 'bolt',
    title: 'It starts with a push to main',
    text: 'Commit your change and push it. GitHub Actions picks it up from there.',
    file: 'terminal',
    code: 'git add .\ngit commit -m "Update app"\ngit push origin main',
  },
  {
    name: 'Build',
    icon: 'box',
    title: 'Both apps become Docker images',
    text: 'React is compiled and served by Nginx. The Express API runs on Node 18 Alpine.',
    file: 'frontend/Dockerfile',
    code: 'FROM node:18-alpine AS build\nWORKDIR /app\nCOPY . .\nRUN npm install && npm run build\nFROM nginx:alpine',
  },
  {
    name: 'Publish',
    icon: 'rocket',
    title: 'Images go to Docker Hub',
    text: 'The workflow signs in with your repository secrets and pushes both images.',
    file: '.github/workflows/docker.yml',
    code: '- uses: docker/build-push-action@v4\n  with:\n    context: ./backend\n    push: true',
  },
  {
    name: 'Deploy',
    icon: 'check',
    title: 'Your server runs the new version',
    text: 'GitHub Actions connects over SSH, pulls the images and replaces the old containers.',
    file: '.github/workflows/deploy.yml',
    code: 'docker pull <you>/backend:latest\ndocker stop backend\ndocker rm backend\ndocker run -d --name backend \\\n  -p 5000:5000 <you>/backend:latest',
  },
];

const SECRETS = [
  ['DOCKER_USERNAME', 'Your Docker Hub username'],
  ['DOCKER_PASSWORD', 'Your Docker Hub password'],
  ['SSH_HOST', 'Public IP of your server'],
  ['SSH_USER', 'Login user, such as ubuntu'],
  ['SSH_PRIVATE_KEY', 'Contents of your .pem file'],
];

const NAV = [
  ['pipeline', 'Pipeline'],
  ['services', 'Services'],
  ['setup', 'Setup'],
];

const RUN_COMMAND = 'docker-compose up --build';

// Both checks resolve to true when the service answers.
const checkFrontend = () =>
  fetch(`${process.env.PUBLIC_URL}/health.html`, { cache: 'no-store' })
    .then((res) => (res.ok ? res.text() : ''))
    .then((text) => text.trim() === 'OK');

// The API sends no CORS headers, so this only confirms that it is reachable.
const checkBackend = () => {
  const base =
    process.env.REACT_APP_BACKEND_URL ||
    `${window.location.protocol}//${window.location.hostname}:5000`;
  return fetch(`${base}/health`, { mode: 'no-cors', cache: 'no-store' }).then(() => true);
};

function useHealth(check) {
  const [status, setStatus] = useState('Checking');
  useEffect(() => {
    let active = true;
    const run = () =>
      check()
        .catch(() => false)
        .then((ok) => active && setStatus(ok ? 'Healthy' : 'Offline'));
    run();
    const timer = setInterval(run, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [check]);
  return status;
}

// Nginx reports when index.html was built, which is the age of this version.
function versionAge() {
  const minutes = Math.floor((Date.now() - new Date(document.lastModified)) / 60000);
  if (!(minutes >= 1)) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

function useActiveSection() {
  const [active, setActive] = useState('pipeline');
  useEffect(() => {
    const update = () => {
      let current = 'pipeline';
      NAV.forEach(([id]) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) current = id;
      });
      setActive(current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return active;
}

function Logo() {
  return (
    <a className="logo" href="#top">
      <span className="mark"><Icon name="prompt" /></span>
      PipeDock
    </a>
  );
}

function Pipeline() {
  const [current, setCurrent] = useState(STAGES.length - 1);
  const [age] = useState(versionAge);
  const stage = STAGES[current];
  return (
    <section id="pipeline" className="pipeline" aria-label="Pipeline">
      <div className="stages" role="group" aria-label="Pipeline stages">
        {STAGES.map((s, i) => (
          <button
            key={s.name}
            type="button"
            className="stage"
            aria-pressed={i === current}
            onClick={() => setCurrent(i)}
          >
            <span className="node">
              <Icon name={s.icon} />
              {s.icon !== 'check' && <span className="tick"><Icon name="check" /></span>}
            </span>
            {s.name}
          </button>
        ))}
      </div>
      <div className="stage-body">
        <div className="stage-text" aria-live="polite">
          <h2 className="stage-title"><span className="round"><Icon name="check" /></span>{stage.title}</h2>
          <p>{stage.text}</p>
          <div className="deployed"><span className="led" /><b>Deployment successful</b><span className="age">{age}</span></div>
        </div>
        <figure className="terminal">
          <div className="terminal-bar">
            <i /><i /><i />
            <span className="logs"><span className="led" />Live Logs</span>
          </div>
          <figcaption>$ {stage.file}</figcaption>
          <pre>{stage.code}</pre>
          <span className="cursor" aria-hidden="true">&gt;_</span>
        </figure>
      </div>
    </section>
  );
}

function Service({ tone, icon, name, text, logo, logoAlt, status, rows }) {
  return (
    <article className={`service ${tone}`}>
      <header>
        <span className="tile"><Icon name={icon} /></span>
        <div>
          <h3>{name}</h3>
          <p>{text}</p>
        </div>
        <span className={`badge ${status.toLowerCase()}`} role="status"><span className="round"><Icon name="check" /></span>{status}</span>
      </header>
      <div className="service-body">
        <img src={logo} alt={logoAlt} />
        <dl>
          {rows.map(([key, value]) => (
            <div key={key}><dt>{key}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      </div>
    </article>
  );
}

function CopyCommand() {
  const [label, setLabel] = useState('Copy');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(RUN_COMMAND);
      setLabel('Copied');
    } catch {
      setLabel('Press Ctrl+C');
      window.getSelection().selectAllChildren(document.getElementById('run-command'));
    }
    setTimeout(() => setLabel('Copy'), 2000);
  };
  return (
    <div className="command">
      <code id="run-command">{RUN_COMMAND}</code>
      <button type="button" onClick={copy}><Icon name="copy" />{label}</button>
    </div>
  );
}

function App() {
  const frontend = useHealth(checkFrontend);
  const backend = useHealth(checkBackend);
  const active = useActiveSection();
  return (
    <div className="App" id="top">
      <header className="nav">
        <Logo />
        <nav aria-label="Main">
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? 'true' : undefined}>{label}</a>
          ))}
        </nav>
        <a className="btn dark" href="#run"><Icon name="rocket" />Run it locally<Icon name="chevron" /></a>
      </header>

      <main>
        <section className="hero">
          <div className="hero-inner">
            <div className="hero-text">
              <h1>Push your code. <br /><em>PipeDock</em> ships it.</h1>
              <p>A React and Express app that builds, publishes and deploys itself with Docker and GitHub Actions.</p>
              <div className="actions">
                <a className="btn dark" href="#run"><Icon name="play" />Run it locally<Icon name="arrow" /></a>
                <a className="btn light" href="#pipeline"><img src={githubLogo} alt="" />See the pipeline</a>
              </div>
            </div>
            <img className="hero-art" src={heroArt} alt="" />
          </div>
        </section>

        <Pipeline />

        <section id="services" className="services">
          <span className="eyebrow"><span><Icon name="shield" /></span>Health Check</span>
          <div className="services-head">
            <h2>Two containers, each <br />with its own <em>health check</em></h2>
            <p>
              <svg viewBox="0 0 90 28" aria-hidden="true"><path d="M0 15h52l4-5 4 9 6-18 6 26 4-16 3 4h11" /></svg>
              Monitor. Verify. Stay Healthy.
            </p>
          </div>
          <div className="cards">
            <Service
              tone="green" icon="monitor" name="Frontend" status={frontend}
              text="React, compiled to static files and served by Nginx."
              logo={nginxLogo} logoAlt="Nginx"
              rows={[
                ['Local port', '3000'],
                ['Health check', '/health.html'],
                ['Right now', <span className={`now ${frontend.toLowerCase()}`}><span className="led" />{frontend}</span>],
              ]}
            />
            <Service
              tone="blue" icon="database" name="Backend" status={backend}
              text="An Express API running on Node 18 Alpine."
              logo={nodeLogo} logoAlt="Node.js"
              rows={[
                ['Local port', '5000'],
                ['Health check', '/health'],
                ['Checked every', '30 seconds'],
              ]}
            />
          </div>
        </section>

        <section id="setup" className="setup">
          <div className="setup-text">
            <span className="eyebrow"><span><Icon name="lock" /></span>Security</span>
            <h2>Five secrets connect <br />it to your server</h2>
            <p>Add these in your GitHub repository under Settings, then Secrets, then Actions.</p>
            <img src={shieldArt} alt="" />
            <svg className="swoop" viewBox="0 0 46 32" aria-hidden="true"><path d="M2 29C8 14 22 5 43 7m-8-5 8 5-7 6" /></svg>
          </div>
          <table>
            <thead><tr><th scope="col">Secret Name</th><th scope="col">Description</th></tr></thead>
            <tbody>
              {SECRETS.map(([key, value]) => (
                <tr key={key}><th scope="row">{key}</th><td>{value}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section id="run" className="run">
          <img src={serversArt} alt="" />
          <div>
            <h2>Try it on your machine</h2>
            <p>With Docker running, use this command in the project folder. Then open localhost:3000.</p>
            <CopyCommand />
          </div>
        </section>
      </main>

      <footer className="footer">
        <Logo />
        <p>A CI/CD project with Docker and GitHub Actions. <Icon name="heart" /></p>
      </footer>
    </div>
  );
}

export default App;
