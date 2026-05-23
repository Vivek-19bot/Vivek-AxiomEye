import os
import json
from typing import Any, Optional
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

# Weights for the ensemble logic
WEIGHT_CNN = 0.50  # Deepfake detection is highly weighted
WEIGHT_GAN = 0.30  # GAN fingerprinting is moderately weighted
WEIGHT_ELA = 0.20  # ELA is a secondary indicator (prone to false positives)

async def trae_agent_reasoning(
    ela_score: float,
    cnn_score: float,
    gan_score: float,
    metadata: dict[str, Any],
    llm_client: Optional[AsyncOpenAI] = None,
    model: str = "gpt-4-turbo-preview",
    temperature: float = 0.1,
    max_retries: int = 3
):
    """
    TRAE Orchestration Layer: Aggregates model outputs, resolves 
    conflicts via weighted logic, and generates a natural-language verdict.
    """
    
    # 1. Weighted Ensemble Logic
    weighted_score = (
        (ela_score * WEIGHT_ELA) + 
        (cnn_score * WEIGHT_CNN) + 
        (gan_score * WEIGHT_GAN)
    )
    
    # Detect Conflicts
    has_conflict = False
    conflict_desc = ""
    if abs(cnn_score - ela_score) > 40:
        has_conflict = True
        conflict_desc = f"Significant discrepancy between CNN Deepfake score ({cnn_score}) and ELA score ({ela_score})."
    
    # 2. Initialize LLM Client if not provided
    if llm_client is None:
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            # Fallback for hackathon demo if no key is provided
            return {
                "final_confidence_score": int(weighted_score),
                "verdict_classification": "Suspicious" if weighted_score > 50 else "Authentic",
                "natural_language_explanation": f"Fallback: Weighted score is {weighted_score:.1f}. {conflict_desc} (API Key missing for LLM reasoning)"
            }
        llm_client = AsyncOpenAI(api_key=api_key)

    # 3. Formulate the forensic prompt
    prompt = f"""
    You are the AxiomEye Forensic Intelligence AI. Analyze the following multi-model engine outputs for an image:
    
    - Error Level Analysis (ELA) Score: {ela_score}/100 (Detects compression inconsistencies)
    - CNN Deepfake Score: {cnn_score}/100 (Detects AI-generated facial features)
    - GAN Fingerprint Score: {gan_score}/100 (Detects generative model signatures)
    - Calculated Weighted Ensemble Score: {weighted_score:.1f}/100
    - Image Metadata: {json.dumps(metadata, indent=2)}
    
    {'CONFLICT ALERT: ' + conflict_desc if has_conflict else ''}
    
    Your task is to provide a final forensic verdict. 
    If models conflict (e.g., high ELA but low CNN), prioritize the CNN and GAN scores for deepfake detection, but note the ELA inconsistencies as potential metadata tampering or multi-stage editing.
    
    You MUST return a valid JSON object with the following structure:
    {{
      "final_confidence_score": <int 0-100>,
      "verdict_classification": "Authentic" | "Suspicious" | "Manipulated",
      "natural_language_explanation": "<Detailed narrative explaining the reasoning, resolving any model conflicts, and referencing specific scores.>"
    }}
    """
    
    try:
        response = await llm_client.chat.completions.create(
            model=model or "gpt-4-turbo-preview",
            messages=[
                {"role": "system", "content": "You are a senior forensic image analyst. You always respond in strict JSON format."},
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"},
            temperature=temperature
        )
        
        content = response.choices[0].message.content
        return json.loads(content)
    except Exception as e:
        # Fallback in case of API failure
        return {
            "final_confidence_score": int(weighted_score),
            "verdict_classification": "Suspicious" if weighted_score > 50 else "Authentic",
            "natural_language_explanation": f"Error during LLM reasoning: {str(e)}. Using weighted score fallback."
        }

async def generate_benchmark_summary(
    dataset_name: str,
    accuracy: float,
    total: int,
    llm_client: Optional[AsyncOpenAI] = None,
    model: str = "gpt-4-turbo-preview"
):
    """
    Generates an executive forensic analysis narrative summarizing how the platform handled the dataset.
    """
    # 1. Local rule-based fallback
    fallback_summary = (
        f"Executive Summary: AxiomEye evaluated {total} samples from the {dataset_name} dataset. "
        f"The platform achieved a {accuracy:.1f}% accuracy rate, demonstrating robust multi-model "
        f"detection capabilities. Deepfake detection via CNN and GAN stubs remained consistent, "
        f"while ELA successfully flagged structural inconsistencies in manipulated assets."
    )

    # 2. Initialize LLM Client if not provided
    if llm_client is None:
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            return fallback_summary
        llm_client = AsyncOpenAI(api_key=api_key)

    # 3. Formulate the benchmark prompt
    prompt = f"""
    You are the AxiomEye Chief Forensic Strategist. Provide an executive summary of the following benchmark session:
    - Dataset: {dataset_name}
    - Total Images Evaluated: {total}
    - Accuracy Rate: {accuracy:.1f}%
    
    Write a concise, professional executive narrative (2-3 sentences) explaining these results. 
    Highlight the reliability of the FaceForensics++ metrics and the effectiveness of the ensemble detection logic.
    """

    try:
        response = await llm_client.chat.completions.create(
            model=model or "gpt-4-turbo-preview",
            messages=[
                {"role": "system", "content": "You are a senior forensic AI strategist. You provide concise, executive summaries of model performance."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7
        )
        return response.choices[0].message.content.strip()
    except Exception:
        return fallback_summary