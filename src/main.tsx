import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Root from './Root';
import './assets/fonts/fonts.css';
import './styles.css';
import './viewport.css';

import { observeStableViewport } from './motion/stableViewport';

observeStableViewport();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
