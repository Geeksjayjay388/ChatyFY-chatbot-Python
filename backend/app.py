from flask import Flask, request, jsonify
from flask_cors import CORS
from chatbot_engine import ChatbotEngine
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# Initialize chatbot engine with optional Gemini API key from .env
api_key = os.getenv("GOOGLE_API_KEY")
engine = ChatbotEngine(intents_path='intents.json', api_key=api_key)

@app.route('/chat', methods=['POST'])
def chat():
    data = request.json
    message = data.get('message')
    if not message:
        return jsonify({'error': 'No message provided'}), 400
    
    response = engine.chat(message)
    return jsonify({'response': response})

@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'ok',
        'gemini_enabled': engine.use_gemini
    })

if __name__ == '__main__':
    app.run(port=5000, debug=True)
