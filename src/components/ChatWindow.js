import React, { useState, useEffect, useRef } from "react";
import "./ChatWindow.css";
import { getAIMessage } from "../api/api";
import { marked } from "marked";
import ProductCard from "./ProductCard";
import OrderStatus from "./OrderStatus";

function OrderStatusFetcher({ orderNumber }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const API_URL = process.env.REACT_APP_API_URL || '/api';
    fetch(`${API_URL}/orders/${orderNumber}`)
      .then(res => {
        if (!res.ok) throw new Error('Order not found');
        return res.json();
      })
      .then(data => {
        setOrder(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [orderNumber]);

  if (loading) {
    return (
      <div className="message assistant-message">
        <div>Loading order information...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="message assistant-message">
        <div>Sorry, I couldn't find order {orderNumber}. Please check the order number and try again.</div>
      </div>
    );
  }

  return order ? <OrderStatus order={order} /> : null;
}

function ChatWindow({ isOpen, onClose }) {

  const defaultMessage = [{
    role: "assistant",
    content: "Hi! I'm your PartSelect assistant. I can help you with refrigerator and dishwasher parts, installation, troubleshooting, compatibility, and order tracking. What can I help you with today?"
  }];

  const [messages,setMessages] = useState(defaultMessage)
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showEndChatModal, setShowEndChatModal] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [downloadTranscript, setDownloadTranscript] = useState(false);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
      scrollToBottom();
  }, [messages]);

  const parseMessageContent = (content, metadata) => {
    const parts = [];
    let lastIndex = 0;
    
    const tagRegex = /\[(PRODUCT|ORDER):([^\]]+)\]/g;
    let match;
    
    while ((match = tagRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push({
          type: 'text',
          content: content.substring(lastIndex, match.index)
        });
      }
      
      const [fullMatch, type, id] = match;
      parts.push({
        type: type.toLowerCase(),
        id: id,
        position: match.index  // Track position for rendering order
      });
      
      lastIndex = match.index + fullMatch.length;
    }
    
    if (lastIndex < content.length) {
      parts.push({
        type: 'text',
        content: content.substring(lastIndex)
      });
    }
    
    if (parts.length === 0) {
      parts.push({ type: 'text', content });
    }
    
    return parts;
  };

  const handleSend = async (input) => {
    if (input.trim() !== "" && !isLoading) {
      setMessages(prevMessages => [...prevMessages, { role: "user", content: input }]);
      setInput("");
      setIsLoading(true);

      const conversationHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));
      
      const newMessage = await getAIMessage(input, conversationHistory);
      setMessages(prevMessages => [...prevMessages, newMessage]);
      setIsLoading(false);
    }
  };

  const handleEndChat = () => {
    setShowEndChatModal(true);
  };

  const handleDownloadTranscript = () => {
    const transcript = messages.map((msg, index) => {
      const role = msg.role === 'user' ? 'You' : 'PartSelect Assistant';
      const timestamp = new Date().toLocaleString();
      return `[${timestamp}] ${role}:\n${msg.content}\n`;
    }).join('\n');

    const blob = new Blob([transcript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `partselect-chat-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleEndChatConfirm = () => {
    if (rating > 0) {
      console.log('Rating submitted:', { rating, feedback });
    }
    
    if (downloadTranscript) {
      handleDownloadTranscript();
    }
    
    // Reset and close
    setShowEndChatModal(false);
    setMessages(defaultMessage);
    setRating(0);
    setFeedback("");
    setDownloadTranscript(false);
    onClose();
  };

  const handleCancelEndChat = () => {
    setShowEndChatModal(false);
    setRating(0);
    setFeedback("");
  };

  return (
      <>
      <div className={`chat-panel ${isOpen ? 'open' : ''}`} onClick={!isOpen ? () => onClose() : undefined}>
          <div className="button-state">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20 2H4C2.9 2 2 2.9 2 4V22L6 18H20C21.1 18 22 17.1 22 16V4C22 2.9 21.1 2 20 2ZM20 16H6L4 18V4H20V16Z" fill="currentColor"/>
                <path d="M7 9H17V11H7V9ZM7 12H14V14H7V12ZM7 6H17V8H7V6Z" fill="currentColor"/>
              </svg>
              <span>Chat with AI</span>
          </div>
          <div className="chat-panel-header">
              <h2 className="chat-panel-title">PartSelect AI Assistant</h2>
              <div className="header-buttons">
                  <button className="minimize-button" onClick={onClose} title="Minimize">−</button>
                  <button className="close-button" onClick={handleEndChat} title="End Chat">×</button>
              </div>
          </div>
          <div className="messages-container">
              {messages.map((message, index) => {
                const parts = message.content ? parseMessageContent(message.content, message.metadata) : [];
                
                return (
                  <React.Fragment key={index}>
                    <div className={`${message.role}-message-container`}>
                      <div className={`message ${message.role}-message`}>
                        {parts.map((part, partIndex) => {
                          if (part.type === 'text') {
                            return (
                              <div key={`text-${partIndex}`} dangerouslySetInnerHTML={{
                                __html: marked.parse(part.content)
                              }}></div>
                            );
                          } else if (part.type === 'product') {
                            const product = message.metadata?.parts?.find(p => p.partNumber === part.id);
                            if (product) {
                              return (
                                <ProductCard key={`card-${partIndex}`} product={product} />
                              );
                            } else {
                              return (
                                <div key={`card-${partIndex}`} className="error-message">
                                  Sorry, I couldn't find detailed information for part {part.id}. Please contact PartSelect at 1-866-319-8402 (Mon-Sat 8am-8pm EST) for more details.
                                </div>
                              );
                            }
                          } else if (part.type === 'order') {
                            return (
                              <OrderStatusFetcher key={`card-${partIndex}`} orderNumber={part.id} />
                            );
                          }
                          return null;
                        })}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
              {isLoading && (
                  <div className="assistant-message-container">
                      <div className="loading-message">
                          <div className="loading-dots">
                              <span></span>
                              <span></span>
                              <span></span>
                          </div>
                      </div>
                  </div>
              )}
              <div ref={messagesEndRef} />
          </div>
          <div className="input-area">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message..."
              onKeyPress={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  handleSend(input);
                  e.preventDefault();
                }
              }}
              rows="3"
            />
            <button className="send-button" onClick={() => handleSend(input)}>
              Send
            </button>
          </div>
      </div>

      {showEndChatModal && (
          <div className="modal-overlay">
              <div className="modal-content">
                  <h3>How was your experience?</h3>
                  <p>Please rate your chat experience</p>
                  
                  <div className="rating-stars">
                      {[1, 2, 3, 4, 5].map((star) => (
                          <button
                              key={star}
                              className={`star ${rating >= star ? 'selected' : ''}`}
                              onClick={() => setRating(star)}
                          >
                              ★
                          </button>
                      ))}
                  </div>

                  <textarea
                      className="feedback-textarea"
                      placeholder="Any additional feedback? (optional)"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      rows="4"
                  />

                  <div className="download-checkbox">
                      <input
                          type="checkbox"
                          id="download-transcript"
                          checked={downloadTranscript}
                          onChange={(e) => setDownloadTranscript(e.target.checked)}
                      />
                      <label htmlFor="download-transcript">Download chat transcript</label>
                  </div>

                  <div className="modal-buttons">
                      <button className="modal-button cancel" onClick={handleCancelEndChat}>
                          Continue Chat
                      </button>
                      <button 
                          className="modal-button submit" 
                          onClick={handleEndChatConfirm}
                      >
                          End Chat
                      </button>
                  </div>
              </div>
          </div>
      )}
      </>
);
}

export default ChatWindow;
