import { createRoot } from 'react-dom/client';
import '@fontsource-variable/noto-serif-bengali/wght.css';
import App from './App';
import { installAudioUnlock } from './sound';
import './index.css';

installAudioUnlock();

createRoot(document.getElementById('root')!).render(<App />);
