import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import ChatWindow from './components/ChatWindow';
import './index.css';

function App() {
  const [isChatOpen, setIsChatOpen] = useState(false);

  return (
    <div className="app-container">
      <div className="partselect-background">
        <img 
          src={`${process.env.PUBLIC_URL}/partselect.png`}
          alt="PartSelect Website"
          className="background-image"
        />
      </div>
      <ChatWindow isOpen={isChatOpen} onClose={() => setIsChatOpen(!isChatOpen)} />
      <div className="disclaimer">
        This is a technical case study. Not affiliated with PartSelect. All trademarks are property of their respective owners.
      </div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
