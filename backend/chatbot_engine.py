import json
import numpy as np
import nltk
from nltk.stem import WordNetLemmatizer
try:
    import tensorflow as tf
    from tensorflow.keras.models import Sequential
    from tensorflow.keras.layers import Dense, Dropout
    HAS_TF = True
except ImportError:
    HAS_TF = False
try:
    import google.generativeai as genai
    HAS_GEMINI = True
except ImportError:
    HAS_GEMINI = False

import random
import os

lemmatizer = WordNetLemmatizer()

class ChatbotEngine:
    def __init__(self, intents_path='intents.json', api_key=None):
        self.intents_path = intents_path
        self.words = []
        self.classes = []
        self.documents = []
        self.ignore_words = ['?', '!', '.', ',']
        self.model = None
        self.intents = {}
        
        self.load_intents()
        self.prepare_data()
        
        # Initialize Gemini if key is provided
        self.use_gemini = False
        if HAS_GEMINI and api_key:
            try:
                genai.configure(api_key=api_key)
                self.gemini_model = genai.GenerativeModel('gemini-1.5-flash')
                self.use_gemini = True
                print("Gemini LLM initialized successfully.")
            except Exception as e:
                print(f"Error initializing Gemini: {e}")
        
        if HAS_TF:
            self.build_model()
        else:
            print("Warning: TensorFlow not found. Using simple keyword matching fallback.")
        
    def load_intents(self):
        with open(self.intents_path) as file:
            self.intents = json.load(file)
            
    def prepare_data(self):
        for intent in self.intents['intents']:
            for pattern in intent['patterns']:
                w = nltk.word_tokenize(pattern)
                self.words.extend(w)
                self.documents.append((w, intent['tag']))
                if intent['tag'] not in self.classes:
                    self.classes.append(intent['tag'])

        self.words = [lemmatizer.lemmatize(w.lower()) for w in self.words if w not in self.ignore_words]
        self.words = sorted(list(set(self.words)))
        self.classes = sorted(list(set(self.classes)))

        if HAS_TF:
            training = []
            output_empty = [0] * len(self.classes)
            for doc in self.documents:
                bag = []
                pattern_words = [lemmatizer.lemmatize(word.lower()) for word in doc[0]]
                for w in self.words:
                    bag.append(1) if w in pattern_words else bag.append(0)
                output_row = list(output_empty)
                output_row[self.classes.index(doc[1])] = 1
                training.append([bag, output_row])
            random.shuffle(training)
            training = np.array(training, dtype=object)
            self.train_x = list(training[:, 0])
            self.train_y = list(training[:, 1])

    def build_model(self):
        self.model = Sequential()
        self.model.add(Dense(128, input_shape=(len(self.train_x[0]),), activation='relu'))
        self.model.add(Dropout(0.5))
        self.model.add(Dense(64, activation='relu'))
        self.model.add(Dropout(0.5))
        self.model.add(Dense(len(self.train_y[0]), activation='softmax'))
        try:
            sgd = tf.keras.optimizers.legacy.SGD(learning_rate=0.01, decay=1e-6, momentum=0.9, nesterov=True)
        except AttributeError:
            sgd = tf.keras.optimizers.SGD(learning_rate=0.01, momentum=0.9, nesterov=True)
        self.model.compile(loss='categorical_crossentropy', optimizer=sgd, metrics=['accuracy'])
        self.model.fit(np.array(self.train_x), np.array(self.train_y), epochs=200, batch_size=5, verbose=0)

    def predict_class(self, sentence):
        # Always try intent matching first for localized patterns
        sentence_words = set(self.clean_up_sentence(sentence))
        stop_words = {'what', 'is', 'are', 'you', 'do', 'can', 'how', 'the', 'a', 'an', 'i', 'me', 'my', 'your'}
        significant_words = sentence_words - stop_words
        if not significant_words: significant_words = sentence_words

        scores = []
        for intent in self.intents['intents']:
            score = 0
            for pattern in intent['patterns']:
                pattern_words = set(self.clean_up_sentence(pattern))
                matches = significant_words.intersection(pattern_words)
                score = max(score, len(matches))
            if score > 0:
                scores.append({"intent": intent['tag'], "score": score})
        
        if scores:
            scores.sort(key=lambda x: x['score'], reverse=True)
            # Only return intent if score is high enough OR no LLM is available
            if scores[0]['score'] >= 2 or not self.use_gemini:
                return [{"intent": scores[0]['intent'], "probability": "1.0"}]
        
        return []

    def get_gemini_response(self, msg):
        try:
            response = self.gemini_model.generate_content(msg)
            return response.text
        except Exception as e:
            return f"I ran into an issue finding that answer: {e}"

    def chat(self, msg):
        ints = self.predict_class(msg)
        if not ints and self.use_gemini:
            return self.get_gemini_response(msg)
        
        if not ints:
            return "I'm sorry, I don't understand that. You can try asking about my hobbies, jokes, or even philosophy!"
            
        tag = ints[0]['intent']
        for i in self.intents['intents']:
            if i['tag'] == tag:
                return random.choice(i['responses'])
        return "I'm sorry, I encountered a logic error."

    def clean_up_sentence(self, sentence):
        sentence_words = nltk.word_tokenize(sentence)
        sentence_words = [lemmatizer.lemmatize(word.lower()) for word in sentence_words]
        return sentence_words

if __name__ == "__main__":
    engine = ChatbotEngine()
    print("Chatbot is ready!")
    while True:
        message = input("> ")
        if message.lower() == "quit":
            break
        print(engine.chat(message))
