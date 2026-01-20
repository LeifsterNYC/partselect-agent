# PartSelect AI Chat Agent - Case Study

An AI-powered chat agent for PartSelect that specializes in refrigerator and dishwasher parts. Built for the Instalily AI case study.

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- npm
- Anthropic API key

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```bash
nano .env
```

4. Add your Anthropic API key to `.env`:
```
ANTHROPIC_API_KEY=your_api_key_here
PORT=3001
```

5. Start the backend server:
```bash
npm start
```

The backend will run on `http://localhost:3001`

### Frontend Setup

1. In a SEPARATE terminal, navigate to project root:
```bash
cd ..
```
2. Add localhost api to `.env` if hosting locally:
```
REACT_APP_API_URL=http://localhost:3001/api
```

3. Install dependencies:
```bash
npm install
```

3. Start the React app:
```bash
npm start
```

The frontend will run on `http://localhost:3000`

If the agent says it is having trouble connecting, make sure the backend is running separately and that you did not kill the terminal.


## Disclaimer

**This project is a technical case study and is not affiliated with, endorsed by, or connected to PartSelect or any related companies. All brand assets, trademarks, and product information are property of their respective owners. This demonstration was created solely for educational and evaluation purposes.**

## License

This project was created for the Instalily AI case study evaluation.
