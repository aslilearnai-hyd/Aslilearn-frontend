import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/base.css';
import './styles/kit.css';
import './styles/frame.css';
import './styles/motion.css';
import App from './App';

const root = createRoot(document.getElementById('root')!);
// The kit page is for comparing parts while building. The branch is cut out of the real build.
if (import.meta.env.DEV && window.location.pathname === '/v2/kit') void import('./lab/KitPage').then(({ KitPage }) => root.render(<KitPage />));
else root.render(<App />);
