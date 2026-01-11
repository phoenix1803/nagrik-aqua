#!/usr/bin/env python3
"""
AI Image Captioning Service
Generates captions for waterlogging reports using Google Gemini Vision API
"""

import os
import json
from pathlib import Path

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL")

def generate_caption(image_path: str) -> dict:
    """
    Generate caption for a waterlogging report image using Gemini Vision API
    
    Args:
        image_path: Path to the image file
        
    Returns:
        dict with caption, confidence, and detected_elements
    """


def call_gemini_api(image_path: str) -> dict:
    """
    Call Google Gemini Vision API 
    
    This function demonstrates how the API would be called in production.
    Currently returns mock data for development/testing.
    """
    
    if not GEMINI_API_KEY:
        print("WARNING: GEMINI_API_KEY not set. Using mock captions.")
        return generate_caption(image_path)
    
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.GenerativeModel(GEMINI_MODEL)
        
        with open(image_path, 'rb') as f:
             image_data = f.read()
         
        response = model.generate_content([
             "Analyze this waterlogging image. Describe: waterlogging severity, road condition, visible damage, water clarity",
             {"mime_type": "image/jpeg", "data": image_data}
         ])
         
        return {"caption": response.text}
        
        
    except Exception as e:
        print(f"Error calling Gemini API: {e}")
        return generate_caption(image_path)

def batch_caption_images(image_dir: str) -> list:
    """
    Process multiple images and generate captions
    """
    results = []
    image_path = Path(image_dir)
    
    for img_file in image_path.glob("*.jpg"):
        caption = call_gemini_api(str(img_file))
        results.append({
            "filename": img_file.name,
            "caption": caption
        })
    
    return results

if __name__ == "__main__":
    
    print(f"GEMINI_API_KEY configured: {bool(GEMINI_API_KEY)}")
    print(f"Model: {GEMINI_MODEL}")
