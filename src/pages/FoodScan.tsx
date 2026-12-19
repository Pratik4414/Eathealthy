import { supabase } from "../lib/supabase";
import { getAuth } from "firebase/auth";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import * as tf from "@tensorflow/tfjs";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Camera, Cpu, Loader2, Sparkles, Upload } from "lucide-react";
import { useToast } from "../context/ToastContext";
import { useMeals } from "../hooks/useMeals";

type MacroChartPoint = {
  name: string;
  grams: number;
  kcal: number;
  percent: number;
  color: string;
};

type NutritionPayload = {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  estimatedWeight: number;
};

type ScanResult = {
  foodName: string;
  confidence: number;
  nutrition: NutritionPayload;
  insights: string[];
};

type PreviewState = {
  type: "idle" | "image" | "camera";
  src: string | null;
};

export default function FoodScan() {
  const showPer100gFoods = ["rice", "chicken breast", "paneer", "dal", "raw oats", "sweet potato", "boiled soya chunks"];
  const imgRef = useRef<HTMLImageElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previousPreviewRef = useRef<PreviewState>({ type: "idle", src: null });
  const { pushToast } = useToast();
  const { addMeal } = useMeals();

  const [model, setModel] = useState<tf.LayersModel | null>(null);
  const [labels, setLabels] = useState<string[]>([]);
  const [preview, setPreview] = useState<PreviewState>({ type: "idle", src: null });
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isLatestScanSaved, setIsLatestScanSaved] = useState(false);

  // 🔥 Load Model
  useEffect(() => {
    const loadModel = async () => {
      const loadedModel = await tf.loadLayersModel("/model/model.json?v=7");
      setModel(loadedModel);

      const metadata = await fetch("/model/metadata.json");
      const meta = await metadata.json();
      setLabels(meta.labels);

      console.log("Labels:", meta.labels);
      console.log("Model Loaded ✅");
    };
    loadModel();
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // 📂 Upload Image
  const handleUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    stopCamera();
    setCameraError(null);

    const reader = new FileReader();
    reader.onload = () => {
      setPreview({ type: "image", src: reader.result as string });
      setScanResult(null);
      setIsLatestScanSaved(false);
    };
    reader.readAsDataURL(file);
  };

  const handleStartCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const message = "Camera is not available on this device/browser.";
      setCameraError(message);
      pushToast(message, "error");
      return;
    }

    if (!window.isSecureContext) {
      const message = "Camera requires HTTPS. Please open the app in a secure context.";
      setCameraError(message);
      pushToast(message, "error");
      return;
    }

    try {
      setCameraError(null);
      stopCamera();
      previousPreviewRef.current = preview;
      setPreview({ type: "camera", src: null });

      const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      const preferredVideoConstraints: MediaTrackConstraints = isMobileDevice
        ? {
            facingMode: { ideal: "environment" },
            width: { ideal: 640 },
            height: { ideal: 480 },
          }
        : {
            width: { ideal: 640 },
            height: { ideal: 480 },
          };

      let stream: MediaStream;

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: preferredVideoConstraints,
          audio: false,
        });
      } catch (environmentError) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });
        console.warn("Environment camera unavailable, fell back to user camera", environmentError);
      }

      streamRef.current = stream;
      console.log("Using device:", stream);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play().catch((playError) => {
          console.warn("Video autoplay was blocked", playError);
        });
      }

      setScanResult(null);
      console.log("Camera started");
    } catch (error) {
      console.error(error);
      const errorName = error instanceof DOMException ? error.name : "";
      const permissionDenied = errorName === "NotAllowedError" || errorName === "SecurityError";
      const message = permissionDenied
        ? "Allow camera access in browser settings"
        : "Camera not working on this device/browser. Try updating Chrome or using another camera.";
      setCameraError(message);
      if (permissionDenied) {
        alert(message);
      }
      pushToast(message, "error");
      stopCamera();
      setPreview(previousPreviewRef.current);
    }
  };

  const handleCapture = () => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    const width = video.videoWidth;
    const height = video.videoHeight;

    if (!width || !height) {
      const message = "Camera is not ready yet. Please try again.";
      setCameraError(message);
      pushToast(message, "error");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      const message = "Failed to capture image from camera.";
      setCameraError(message);
      pushToast(message, "error");
      return;
    }

    context.drawImage(video, 0, 0, width, height);
    const capturedImage = canvas.toDataURL("image/jpeg", 0.92);

    setPreview({ type: "image", src: capturedImage });
    setScanResult(null);
    setIsLatestScanSaved(false);
    setCameraError(null);
    stopCamera();
  };

  const handleCancelCamera = () => {
    stopCamera();
    setPreview(previousPreviewRef.current);
    setCameraError(null);
  };

  // 🧠 Scan Food
  const scanFood = async () => {
    const selectedImage = preview.type === "image" ? preview.src : null;
    if (!model || !selectedImage) return;

    setIsScanning(true);

    let tensorImg: tf.Tensor3D | null = null;
    let cropped: tf.Tensor | null = null;
    let tensor: tf.Tensor | null = null;
    let predictionTensor: tf.Tensor | null = null;

    try {
      // ✅ Clean image load
      const img = new Image();
      img.src = selectedImage;

      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error("Failed to load image for scanning"));
      });

      tensorImg = tf.browser.fromPixels(img);

      const [h, w] = tensorImg.shape;

      const size = Math.min(h, w);
      const top = Math.floor((h - size) / 2);
      const left = Math.floor((w - size) / 2);

      cropped = tensorImg.slice([top, left, 0], [size, size, 3]);

      tensor = cropped
        .resizeBilinear([224, 224])
        .expandDims(0)
        .toFloat()
        .div(255);

      predictionTensor = model.predict(tensor) as tf.Tensor;
      const predictions = await predictionTensor.data();

      const maxIndex = predictions.indexOf(Math.max(...predictions));
      const detectedFood = labels[maxIndex];
      const confidence = predictions[maxIndex];

      // 🍽️ Local fallback nutrition map
      const nutritionMap: Record<string, NutritionPayload> = {
        rice: { calories: 130, protein: 2.5, carbs: 28, fats: 0.3, fiber: 1, estimatedWeight: 150 },
        dal: { calories: 180, protein: 9, carbs: 25, fats: 2, fiber: 6, estimatedWeight: 150 },
        egg: { calories: 155, protein: 13, carbs: 1.1, fats: 11, fiber: 0, estimatedWeight: 60 },
        roti: { calories: 120, protein: 3, carbs: 20, fats: 1, fiber: 2, estimatedWeight: 40 },
        paneer: { calories: 265, protein: 18, carbs: 1.2, fats: 20, fiber: 0, estimatedWeight: 100 },
        banana: { calories: 89, protein: 1.1, carbs: 23, fats: 0.3, fiber: 2.6, estimatedWeight: 118 },
        "chicken breast": { calories: 165, protein: 31, carbs: 0, fats: 3.6, fiber: 0, estimatedWeight: 100 },
        "raw oats": { calories: 389, protein: 16.9, carbs: 66.3, fats: 6.9, fiber: 10.6, estimatedWeight: 100 },
        "sweet potato": { calories: 86, protein: 1.6, carbs: 20.1, fats: 0.1, fiber: 3, estimatedWeight: 100 },
        "boiled soya chunks": { calories: 141, protein: 16.6, carbs: 9.9, fats: 6.7, fiber: 5.3, estimatedWeight: 100 },
      };

      const fallbackNutrition = nutritionMap[detectedFood];
      let selectedNutrition: NutritionPayload | null = fallbackNutrition ?? null;
      let nutritionSource = "Local nutrition fallback";

      // 🔥 Try backend nutrition API with timeout; gracefully fall back if unavailable
      const backendBaseUrl = (
        (import.meta.env.VITE_BACKEND_URL as string | undefined) ||
        "https://eathealthy-backend.onrender.com"
      ).replace(/\/$/, "");

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 6000);
      try {
        const response = await fetch(`${backendBaseUrl}/get-nutrition`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            foodName: detectedFood,
          }),
          signal: controller.signal,
        });

        if (response.ok) {
          const data = await response.json();
          if (
            typeof data?.calories === "number" &&
            Number.isFinite(data.calories) &&
            typeof data?.protein === "number" &&
            Number.isFinite(data.protein) &&
            typeof data?.carbs === "number" &&
            Number.isFinite(data.carbs) &&
            typeof data?.fats === "number" &&
            Number.isFinite(data.fats)
          ) {
            selectedNutrition = {
              calories: Math.round(data.calories),
              protein: Number(data.protein.toFixed(1)),
              carbs: Number(data.carbs.toFixed(1)),
              fats: Number(data.fats.toFixed(1)),
              fiber: fallbackNutrition?.fiber ?? 0,
              estimatedWeight: fallbackNutrition?.estimatedWeight ?? 100,
            };
            nutritionSource = data.source || "Backend nutrition API";
          }
        }
      } catch (_apiErr) {
        // Use local fallback when backend is offline or times out
      } finally {
        window.clearTimeout(timeoutId);
      }

      if (!selectedNutrition) {
        pushToast("Could not find nutrition details for detected food.", "error");
        return;
      }

      setScanResult({
        foodName: detectedFood.toUpperCase(),
        confidence: Math.round(confidence * 100),
        nutrition: selectedNutrition,
        insights: ["Detected using client-side TensorFlow.js model", `Nutrition source: ${nutritionSource}`],
      });

      addMeal({
        name: detectedFood.toUpperCase(),
        calories: selectedNutrition.calories,
        protein: selectedNutrition.protein,
        carbs: selectedNutrition.carbs,
        fats: selectedNutrition.fats,
        quantity: 1,
        estimatedWeight: selectedNutrition.estimatedWeight,
        timestamp: new Date(),
      });
      setIsLatestScanSaved(true);
      pushToast("Meal saved to today's history ✅", "success");

      // 🔥 Save Supabase
      const user = getAuth().currentUser;
      if (supabase && user) {
        await supabase.from("meals").insert([
          {
            user_id: user.uid,
            name: detectedFood,
            calories: selectedNutrition.calories,
            time: "scan",
          },
        ]);
      }

    } catch (err) {
      console.error(err);
      pushToast("Food scan failed. Please try another image.", "error");
    } finally {
      predictionTensor?.dispose();
      tensor?.dispose();
      cropped?.dispose();
      tensorImg?.dispose();
      setIsScanning(false);
    }
  };

  // 📊 Chart
  const chartData = useMemo(() => {
    if (!scanResult) return [];

    const macros: MacroChartPoint[] = [
      {
        name: "Protein",
        grams: scanResult.nutrition.protein,
        kcal: scanResult.nutrition.protein * 4,
        percent: 0,
        color: "#22c55e",
      },
      {
        name: "Carbs",
        grams: scanResult.nutrition.carbs,
        kcal: scanResult.nutrition.carbs * 4,
        percent: 0,
        color: "#eab308",
      },
      {
        name: "Fats",
        grams: scanResult.nutrition.fats,
        kcal: scanResult.nutrition.fats * 9,
        percent: 0,
        color: "#f97316",
      },
    ];

    const total = macros.reduce((sum, m) => sum + m.kcal, 0);

    return macros.map((m) => ({
      ...m,
      percent: Number(((m.kcal / total) * 100).toFixed(1)),
    }));
  }, [scanResult]);

  const handleAddToMeal = () => {
    if (!scanResult) return;

    if (isLatestScanSaved) {
      pushToast("This scan is already saved in today's meals.", "success");
      return;
    }

    addMeal({
      name: scanResult.foodName,
      calories: scanResult.nutrition.calories,
      protein: scanResult.nutrition.protein,
      carbs: scanResult.nutrition.carbs,
      fats: scanResult.nutrition.fats,
      quantity: 1,
      estimatedWeight: scanResult.nutrition.estimatedWeight,
      timestamp: new Date(),
    });

    pushToast("Meal added successfully ✅", "success");
    setIsLatestScanSaved(true);
    setPreview({ type: "idle", src: null });
    setScanResult(null);
  };

  return (
    <section className="space-y-6">
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles size={18} />
          <h2 className="text-xl font-bold">AI Food Scanner</h2>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <div className="bg-[#111827] p-3 rounded-xl">
            <div className="aspect-video bg-[#1f2937] rounded-lg flex items-center justify-center">
              {preview.type === "camera" ? (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : preview.type === "image" && preview.src ? (
                <img ref={imgRef} src={preview.src} className="w-full h-full object-cover" />
              ) : (
                <p className="text-gray-300">📸 Upload image</p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <label className="button-ghost flex items-center gap-2 cursor-pointer">
              <Upload size={16} />
              Upload Image
              <input type="file" className="hidden" onChange={handleUpload} />
            </label>

            <div className="space-y-2">
              <button
                onClick={handleStartCamera}
                className="button-ghost w-full flex items-center justify-center gap-2"
              >
                <Camera size={16} />
                Scan with Camera
              </button>

              {cameraError && <p className="text-sm text-red-400">{cameraError}</p>}

              {preview.type === "camera" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    onClick={handleCapture}
                    className="button-primary w-full flex items-center justify-center gap-2"
                  >
                    Capture
                  </button>
                  <button
                    onClick={handleCancelCamera}
                    className="button-ghost w-full flex items-center justify-center gap-2"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <button onClick={scanFood} className="button-primary w-full flex items-center justify-center gap-2">
              {isScanning ? <Loader2 className="animate-spin" /> : <Cpu />}
              Scan Food
            </button>
          </div>
        </div>
      </div>

      {scanResult && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="glass-card p-6 space-y-4">
            {showPer100gFoods.includes(scanResult.foodName.toLowerCase()) && (
              <div className="text-right text-xs text-gray-400">(per 100g)</div>
            )}
            <div className="flex justify-between">
              <h3 className="text-xl font-bold">🍽️ {scanResult.foodName}</h3>
              <span className="bg-green-500 text-white px-3 py-1 rounded-full text-sm">
                {scanResult.confidence}%
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-500 text-white p-4 rounded-xl">Calories: {scanResult.nutrition.calories}</div>
              <div className="bg-green-500 text-white p-4 rounded-xl">Protein: {scanResult.nutrition.protein}g</div>
              <div className="bg-yellow-500 text-white p-4 rounded-xl">Carbs: {scanResult.nutrition.carbs}g</div>
              <div className="bg-orange-500 text-white p-4 rounded-xl">Fats: {scanResult.nutrition.fats}g</div>
            </div>

            <button onClick={handleAddToMeal} className="button-primary">Add to Meal 🍽️</button>
          </div>

          <div className="glass-card p-6">
            <h3 className="text-lg font-semibold mb-4">Macronutrients</h3>
            <div className="h-60">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={chartData} dataKey="percent" innerRadius={54} outerRadius={86}>
                    {chartData.map((e) => <Cell key={e.name} fill={e.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
