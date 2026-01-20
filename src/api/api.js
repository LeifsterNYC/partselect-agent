const API_URL = process.env.REACT_APP_API_URL || '/api';

export const getAIMessage = async (userQuery, conversationHistory = []) => {
  try {
    const response = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: userQuery,
        conversationHistory: conversationHistory
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    
    return {
      role: "assistant",
      content: data.content,
      intent: data.intent,
      metadata: data.metadata
    };
  } catch (error) {
    console.error('error calling backend:', error);
    return {
      role: "assistant",
      content: "Sorry, I'm having trouble connecting to the server. Please make sure the backend is running on port 3001."
    };
  }
};

export const getPartDetails = async (partNumber) => {
  try {
    const response = await fetch(`${API_URL}/parts/${partNumber}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('error fetching part details:', error);
    return null;
  }
};

export const checkCompatibility = async (partNumber, modelNumber) => {
  try {
    const response = await fetch(`${API_URL}/compatibility`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ partNumber, modelNumber })
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('error checking compatibility:', error);
    return null;
  }
};
