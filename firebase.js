const firebaseConfig = {
  apiKey: "AIzaSyANyXIU8pBQQoIQMqMBbibNqX-UaeEkQwU",
  authDomain: "moodtracker-bbad0.firebaseapp.com",
  databaseURL: "https://moodtracker-bbad0-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "moodtracker-bbad0",
  storageBucket: "moodtracker-bbad0.appspot.com",
  messagingSenderId: "695745553283",
  appId: "1:695745553283:web:38fb66264e41e4a8e10cb6",
  measurementId: "G-SWN0DWG9RR"
};

firebase.initializeApp(firebaseConfig);
console.log("Firebase initialized successfully from firebase.js");


window.firebaseConfig = firebaseConfig;