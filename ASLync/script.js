var room_id;
var getUserMedia =
  navigator.getUserMedia ||
  navigator.webkitGetUserMedia ||
  navigator.mozGetUserMedia;
var local_stream;
var screenStream;
var peer = null;
var currentPeer = null;
var currentDataConn = null;
var recognition = null;

function createRoom() {
  room_id = uuidv4();
  room_el = document.getElementById("room-input");
  room_el.value = room_id;
  join_button = document.getElementById("join-button");
  const shareScreenBtn = document.getElementById("share-screen-button");

  // Screen Share Event Listener
  if (shareScreenBtn) {
    shareScreenBtn.addEventListener("click", toggleScreenShare);
  }

  peer = new Peer(room_id);
  peer.on("connection", (conn) => {
    handleDataConnection(conn);
  });
  peer.on("open", (id) => {
    overlay(`Peer Connected with ID: ${id}`);
    getUserMedia(
      { video: { width: 1280, height: 720 }, audio: true },
      (stream) => {
        local_stream = stream;
        setLocalStream(local_stream);
      },
      (err) => {
        console.log(err);
      }
    );
    overlay("Waiting for your friend to join!");
    setupSpeechRecognition();
  });

  join_button.textContent = "Leave Room";
  join_button.onclick = () => window.location.reload();

  peer.on("call", (call) => {
    call.answer(local_stream);
    call.on("stream", (stream) => {
      setRemoteStream(stream);
    });
    currenPeer = call;
  });
}

function overlay(msg) {
  overlay_el = document.getElementById("overlay");
  overlay_text = document.getElementById("overlay-text");
  overlay_text.textContent = msg;
  overlay_el.hidden = false;
  setTimeout(() => {
    overlay_el.hidden = true;
  }, 3000);
}

function setLocalStream(stream) {
  let video = document.getElementById("local-video");
  video.srcObject = stream;
  video.muted = true;
  video.play();
}

function setRemoteStream(stream) {
  let video = document.getElementById("remote-video");
  video.srcObject = stream;
}

function joinRoom() {
  join_button = document.getElementById("join-button");
  overlay("Joining Room");
  let room = document.getElementById("room-input").value;
  if (room == " " || room == "") {
    overlay("Please enter room number");
    return;
  }
  room_id = room;
  peer = new Peer();
  peer.on("open", (id) => {
    console.log("Connected with Id: " + id);
    getUserMedia(
      { video: true, audio: true },
      (stream) => {
        local_stream = stream;
        setLocalStream(local_stream);
        overlay("Joining peer");
        let conn = peer.connect(room_id);
        handleDataConnection(conn);
        setupSpeechRecognition();
        let call = peer.call(room_id, stream);
        call.on("stream", (stream) => {
          setRemoteStream(stream);
        });
        currentPeer = call;
      },
      (err) => {
        console.log(err);
      }
    );
  });
  join_button.textContent = "Leave Room";
  join_button.onclick = () => window.location.reload();

  const shareScreenBtn = document.getElementById("share-screen-button");
  if (shareScreenBtn) {
    shareScreenBtn.addEventListener("click", toggleScreenShare);
  }
}

let isSharingScreen = false;

async function toggleScreenShare() {
  const shareScreenBtn = document.getElementById("share-screen-button");

  if (!isSharingScreen) {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: "always" },
        audio: false
      });

      const screenTrack = screenStream.getVideoTracks()[0];

      // Replace video track for all connections
      if (peer) {
        for (const connId in peer.connections) {
          peer.connections[connId].forEach((conn) => {
            if (conn.peerConnection) {
              const sender = conn.peerConnection.getSenders().find((s) => s.track.kind === "video");
              if (sender) {
                sender.replaceTrack(screenTrack);
              }
            }
          });
        }
      }

      // Update local view
      setLocalStream(screenStream);

      screenTrack.onended = () => {
        stopScreenShare();
      };

      isSharingScreen = true;
      shareScreenBtn.textContent = "Stop Sharing";
      shareScreenBtn.classList.add("recording"); // Add a class for styling if needed

    } catch (err) {
      console.error("Error sharing screen:", err);
      overlay("Failed to share screen");
    }
  } else {
    stopScreenShare();
  }
}

async function stopScreenShare() {
  const shareScreenBtn = document.getElementById("share-screen-button");

  // Revert to camera
  getUserMedia(
    { video: { width: 1280, height: 720 }, audio: true },
    (stream) => {
      local_stream = stream;

      // Replace track back to camera
      if (peer) {
        const videoTrack = local_stream.getVideoTracks()[0];
        for (const connId in peer.connections) {
          peer.connections[connId].forEach((conn) => {
            if (conn.peerConnection) {
              const sender = conn.peerConnection.getSenders().find((s) => s.track.kind === "video");
              if (sender) {
                sender.replaceTrack(videoTrack);
              }
            }
          });
        }
      }

      setLocalStream(local_stream);
      isSharingScreen = false;
      shareScreenBtn.textContent = "Share Screen";
      shareScreenBtn.classList.remove("recording");
    },
    (err) => {
      console.log(err);
      overlay("Failed to revert to camera");
    }
  );
}


function uuidv4() {
  return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, (c) =>
    (
      c ^
      (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))
    ).toString(16)
  );
}

function handleDataConnection(conn) {
  currentDataConn = conn;

  conn.on('open', () => {
    console.log('Data connection established');
  });

  conn.on('data', (data) => {
    if (data.type === 'caption') {
      showCaption(data.text);
    }
  });

  conn.on('error', (err) => {
    console.error('Data connection error:', err);
  });
}

function setupSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    console.warn("Speech Recognition API not supported in this browser.");
    overlay("Speech Recognition not supported in this browser");
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.continuous = true;

  recognition.onresult = (event) => {
    let finalTranscript = '';
    let interimTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript;
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }

    const text = finalTranscript || interimTranscript;

    // Show local caption for feedback
    if (text) {
      showCaption(`You: ${text}`);
    }

    if (text && currentDataConn && currentDataConn.open) {
      currentDataConn.send({
        type: 'caption',
        text: text
      });
    }
  };

  recognition.onend = () => {
    // Restart recognition to keep it continuous
    try {
      recognition.start();
    } catch (e) {
      console.log("Recognition restart blocked", e);
    }
  };

  recognition.onerror = (event) => {
    console.error("Speech recognition error", event.error);
    if (event.error === 'not-allowed') {
      overlay("Mic access denied for speech recognition");
    } else if (event.error === 'no-speech') {
      // Ignore no-speech errors
      return;
    } else {
      console.log("Speech Error: " + event.error);
    }
  };

  try {
    recognition.start();
    console.log("Speech recognition started");
  } catch (e) {
    console.error("Failed to start recognition", e);
  }
}

let captionTimeout;
function showCaption(text) {
  const container = document.getElementById('captions-container');
  if (!container) return;

  container.textContent = text;
  container.hidden = false;
  container.style.opacity = '1';

  // Clear previous timeout handling
  if (captionTimeout) clearTimeout(captionTimeout);

  // Auto-hide after 3 seconds of silence
  captionTimeout = setTimeout(() => {
    container.style.opacity = '0';
    setTimeout(() => {
      if (container.style.opacity === '0') {
        container.hidden = true;
        container.textContent = '';
      }
    }, 300);
  }, 3000);
}
