import { useState, useRef, useCallback, useEffect } from "react";
import Tesseract from "tesseract.js";
import { searchCards } from "../api";
import CardGrid from "../components/CardGrid";
import CardModal from "../components/CardModal";

function ScannerPage() {
  // Camera state
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState("user");

  // OCR state
  const [capturedImage, setCapturedImage] = useState(null);
  const [ocrStatus, setOcrStatus] = useState("");
  const [ocrProgress, setOcrProgress] = useState(0);
  const [extractedText, setExtractedText] = useState("");

  // Search state
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedCard, setSelectedCard] = useState(null);

  // File upload ref
  const fileInputRef = useRef(null);

  // Start camera
const startCamera = useCallback(async () => {
  try {
    const mediaStream = await navigator.mediaDevices.getUserMedia({
      video: true
    });
    setStream(mediaStream);
    setCameraActive(true);
  } catch (err) {
    console.error("Camera access denied:", err);
    setOcrStatus("Camera access denied. Try uploading an image instead.");
  }
}, []);

useEffect(() => {
  if (stream && videoRef.current) {
    videoRef.current.srcObject = stream;
    videoRef.current.play();
  }
}, [stream, cameraActive]);



  // Stop camera
  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setCameraActive(false);
  }, [stream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  // Flip camera
  const flipCamera = useCallback(() => {
    stopCamera();
    setFacingMode(f => f === "environment" ? "user" : "environment");
  }, [stopCamera]);


  // Capture photo from video
  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0);

    // Crop to center area where the card name typically is (top ~25% of image)
    const cropCanvas = document.createElement("canvas");
    const cropHeight = Math.floor(canvas.height * 0.25);
    cropCanvas.width = canvas.width;
    cropCanvas.height = cropHeight;
    const cropCtx = cropCanvas.getContext("2d");
    cropCtx.drawImage(canvas, 0, 0, canvas.width, cropHeight, 0, 0, canvas.width, cropHeight);

    const fullImage = canvas.toDataURL("image/png");
    const croppedImage = cropCanvas.toDataURL("image/png");

    setCapturedImage(fullImage);
    stopCamera();
    processImage(croppedImage, fullImage);
  }, [stopCamera]);

  // Handle file upload
  const handleFileUpload = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const fullImage = event.target.result;
      setCapturedImage(fullImage);
      stopCamera();

      // Create a temporary image to crop the top portion
      const img = new Image();
      img.onload = () => {
        const cropCanvas = document.createElement("canvas");
        const cropHeight = Math.floor(img.height * 0.25);
        cropCanvas.width = img.width;
        cropCanvas.height = cropHeight;
        const ctx = cropCanvas.getContext("2d");
        ctx.drawImage(img, 0, 0, img.width, cropHeight, 0, 0, img.width, cropHeight);
        const croppedImage = cropCanvas.toDataURL("image/png");
        processImage(croppedImage, fullImage);
      };
      img.src = fullImage;
    };
    reader.readAsDataURL(file);
  }, [stopCamera]);


// ── Send image to Claude for identification ────────
  const processImage = async (croppedImage, fullImage) => {
    setOcrStatus("Identifying card with AI...");
    setOcrProgress(50);
    setSearchResults([]);
    setExtractedText("");

    try {
      const { scanCard } = await import("../api");
      const res = await scanCard(fullImage);
      const data = res.data;

      setOcrProgress(100);

      if (data.error) {
        setOcrStatus("Could not identify card. Type the name below.");
        return;
      }

      const cardName = data.cardName || "";
      const details = [
        cardName,
        data.setName && `Set: ${data.setName}`,
        data.cardNumber && `#${data.cardNumber}`,
        data.rarity,
      ].filter(Boolean).join(" · ");

      setExtractedText(details);

      if (cardName.length >= 2) {
        setManualQuery(cardName);
        setOcrStatus(`Identified: "${cardName}"`);
        await searchForCard(cardName);
      } else {
        setOcrStatus("Could not read the card name. Type it below.");
      }
    } catch (err) {
      console.error("Scan error:", err);
      setOcrStatus("Scan failed. Is the backend running? Type the name below.");
    }
  };

  // Extract the most likely card name from OCR text
  const extractCardName = (text) => {
    const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 1);

    for (const line of lines) {
      // Clean up common OCR artifacts
      let cleaned = line
        .replace(/[^a-zA-Z\s'-]/g, "")
        .replace(/\s+/g, " ")
        .trim();

      // Skip lines that are clearly not card names
      if (cleaned.length < 2) continue;
      if (/^(basic|stage|hp|weakness|resistance|retreat)/i.test(cleaned)) continue;
      if (/^\d+$/.test(cleaned)) continue;

      return cleaned;
    }

    // Fallback: return first line cleaned up
    return lines[0]?.replace(/[^a-zA-Z\s'-]/g, "").trim() || text.substring(0, 30);
  };

  // Search for the card
  const searchForCard = async (name) => {
    setSearching(true);
    try {
      const res = await searchCards({ q: name, page: 1, pageSize: 12 })
      const cards = res.data.data || [];
      setSearchResults(cards);

      if (cards.length === 0) {
        setOcrStatus(`No cards found for "${name}". Try editing the search below.`);
      } else {
        setOcrStatus(`Found ${cards.length} match${cards.length === 1 ? "" : "es"} for "${name}"`);
      }
    } catch (err) {
      console.error("Search error:", err);
      setOcrStatus("Search failed. Is the backend running?");
    } finally {
      setSearching(false);
    }
  };

  // Manual search override
  const [manualQuery, setManualQuery] = useState("");
  const handleManualSearch = async (e) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;
    setOcrStatus(`Searching for "${manualQuery}"...`);
    await searchForCard(manualQuery);
  };

  // Reset everything
  const reset = () => {
    setCapturedImage(null);
    setOcrStatus("");
    setOcrProgress(0);
    setExtractedText("");
    setSearchResults([]);
    setManualQuery("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="scanner-page">
      <div className="scanner-header">
        <h2 className="scanner-title">Card Scanner</h2>
        <p className="scanner-subtitle">Take a photo or upload an image of a card to identify it</p>
      </div>

      {!capturedImage ? (
        <div className="scanner-capture">
          {cameraActive ? (
            <div className="camera-container">
              <video ref={videoRef} autoPlay playsInline muted className="camera-video" />
              <div className="camera-overlay">
                <div className="camera-guide"></div>
              </div>
              <div className="camera-controls">
                <button className="btn-camera-action" onClick={flipCamera}>Flip</button>
                <button className="btn-camera-capture" onClick={capturePhoto}>Capture</button>
                <button className="btn-camera-action" onClick={stopCamera}>Cancel</button>
              </div>
            </div>
          ) : (
            <div className="scanner-options">
              <button className="scanner-option-btn" onClick={startCamera}>
                <span className="scanner-option-icon">&#128247;</span>
                <span className="scanner-option-text">Use Camera</span>
              </button>
              <button className="scanner-option-btn" onClick={() => fileInputRef.current?.click()}>
                <span className="scanner-option-icon">&#128193;</span>
                <span className="scanner-option-text">Upload Image</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileUpload}
                style={{ display: "none" }}
              />
            </div>
          )}
        </div>
      ) : (
        <div className="scanner-results">
          <div className="scanner-preview">
            <img src={capturedImage} alt="Captured card" className="preview-image" />
            <button className="btn-retake" onClick={reset}>Scan Another</button>
          </div>

          {ocrStatus && (
            <div className="ocr-status">
              <span>{ocrStatus}</span>
              {ocrProgress > 0 && ocrProgress < 100 && (
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${ocrProgress}%` }}></div>
                </div>
              )}
            </div>
          )}

          {extractedText && (
            <div className="ocr-text">
              <span className="ocr-text-label">Detected text:</span>
              <span className="ocr-text-value">{extractedText}</span>
            </div>
          )}

          <form className="manual-search" onSubmit={handleManualSearch}>
            <input
              type="text"
              placeholder="Edit card name to refine search..."
              value={manualQuery}
              onChange={(e) => setManualQuery(e.target.value)}
            />
            <button type="submit" disabled={searching}>
              {searching ? "Searching..." : "Search"}
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="scanner-matches">
              <div className="scanner-matches-title">Select the correct card:</div>
              <CardGrid cards={searchResults} onCardClick={setSelectedCard} />
            </div>
          )}
        </div>
      )}

      <canvas ref={canvasRef} style={{ display: "none" }} />

      {selectedCard && (
        <CardModal card={selectedCard} onClose={() => setSelectedCard(null)} />
      )}
    </div>
  );
}

export default ScannerPage;