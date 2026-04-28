import React, { useEffect, useState } from "react";
import * as tf from "@tensorflow/tfjs";

// Firebase
import { db } from "../lib/firebase";
import { addDoc, collection } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Supabase
import { supabase } from "../lib/supabase";

const FoodScanner: React.FC = () => {
  const showPer100gFoods = ["rice", "chicken breast", "paneer", "dal"];
  const normalizeFoodKey = (food: string) =>
    food.toLowerCase().trim().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
  const [model, setModel] = useState<tf.LayersModel | null>(null);
  const [labels, setLabels] = useState<string[]>([]);
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<string>("");
  const [confidence, setConfidence] = useState<number>(0);
  const [nutrition, setNutrition] = useState<any>(null);

  // 🔥 Load model
  useEffect(() => {
    const loadModel = async () => {
      const loadedModel = await tf.loadLayersModel("/model/model.json?v=10");
      setModel(loadedModel);

      const metadata = await fetch("/model/metadata.json");
      const meta = await metadata.json();
      setLabels(meta.labels);

      console.log("Labels:", meta.labels);
      console.log("Model Loaded ✅");
    };

    loadModel();
  }, []);

  // 📂 Image select
  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const file = e.target.files[0];
    setImage(URL.createObjectURL(file));
  };

  // 🧠 Prediction
  const predict = async () => {
    if (!model || !image || labels.length === 0) {
      console.log("Missing things ❌");
      return;
    }

    try {
      // ✅ Load image properly
      const img = new Image();
      img.src = image;

      await new Promise((resolve) => {
        img.onload = resolve;
      });

      // ✅ Convert to tensor
      const tensorImg = tf.browser.fromPixels(img);

      const [h, w] = tensorImg.shape;

      // ✅ center crop
      const size = Math.min(h, w);
      const top = Math.floor((h - size) / 2);
      const left = Math.floor((w - size) / 2);

      const cropped = tensorImg.slice([top, left, 0], [size, size, 3]);

      // ✅ final tensor
      const tensor = cropped
        .resizeBilinear([224, 224])
        .expandDims(0)
        .toFloat()
        .div(255);

      // 🔥 prediction
      const predictionTensor = model.predict(tensor) as tf.Tensor;
      const predictions = await predictionTensor.data();

      console.log(
        labels.map((l, i) => ({
          label: l,
          prob: predictions[i].toFixed(3),
        }))
      );

      const maxIndex = predictions.indexOf(Math.max(...predictions));
      const detectedFood = labels[maxIndex];
      const conf = predictions[maxIndex];

      setResult(detectedFood);
      setConfidence(conf);

      // 🧹 cleanup
      predictionTensor.dispose();
      tensor.dispose();
      tensorImg.dispose();

     
      const nutritionData: any = {
        banana: { calories: 89, protein: 1.1, carbs: 23, fat: 0.3 },
        "chicken breast": { calories: 165, protein: 31, carbs: 0, fat: 3.6 },
        dal: { calories: 116, protein: 9, carbs: 20, fat: 0.4 },
        egg: { calories: 155, protein: 13, carbs: 1.1, fat: 11 },
        paneer: { calories: 265, protein: 18, carbs: 1.2, fat: 20 },
        rice: { calories: 130, protein: 2.5, carbs: 28, fat: 0.3 },
        roti: { calories: 120, protein: 3, carbs: 20, fat: 1 },
        "raw oats": { calories: 389, protein: 16.9, carbs: 66.3, fats: 6.9, fiber: 10.6, estimatedWeight: 100 },
        "sweet potato": { calories: 86, protein: 1.6, carbs: 20.1, fats: 0.1, fiber: 3, estimatedWeight: 100 },
        "boiled soya chunks": { calories: 141, protein: 16.6, carbs: 9.9, fats: 6.7, fiber: 5.3, estimatedWeight: 100 },

      };

      const selectedNutrition = nutritionData[normalizeFoodKey(detectedFood)];
      setNutrition(selectedNutrition || null);

      // 🔥 Firebase
      if (selectedNutrition) {
        await addDoc(collection(db, "scanHistory"), {
          foodName: detectedFood,
          calories: selectedNutrition.calories,
          protein: selectedNutrition.protein,
          carbs: selectedNutrition.carbs,
          fat: selectedNutrition.fat,
          confidence: conf,
          time: new Date(),
        });
      }

      // 🔥 Supabase
      const user = getAuth().currentUser;
      if (supabase && user && selectedNutrition) {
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
      console.error("Prediction Error ❌", err);
    }
  };

  return (
    <div style={{ textAlign: "center" }}>
      <h2>🍔 Food Scanner</h2>

      <input type="file" onChange={handleImage} />

      {image && (
        <div>
          <img
            src={image}
            alt="preview"
            width="200"
            style={{ marginTop: "10px" }}
          />
        </div>
      )}

      <br />

      <button onClick={predict}>Scan Food</button>

      {result && (
        <div>
          <h3 className="text-xl font-bold">
  🍽️ {result.toUpperCase()}
</h3>
          <h4>Confidence: {(confidence * 100).toFixed(2)}%</h4>
        </div>
      )}

      {nutrition && (
        <div>
          {showPer100gFoods.includes(normalizeFoodKey(result)) && (
            <span style={{ display: "block", textAlign: "right", fontSize: "12px", color: "gray" }}>(per 100g)</span>
          )}
          <h4>Calories: {nutrition.calories}</h4>
          <h4>Protein: {nutrition.protein}</h4>
          <h4>Carbs: {nutrition.carbs}</h4>
          <h4>Fat: {nutrition.fat}</h4>
        </div>
      )}
    </div>
  );
};

export default FoodScanner;
