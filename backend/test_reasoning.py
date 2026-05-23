import asyncio
import json
from app.orchestrator.trae_reasoning import trae_agent_reasoning

async def test_reasoning():
    # Test case 1: No conflict, authentic
    print("Test 1: Low scores (Authentic)")
    res1 = await trae_agent_reasoning(
        ela_score=10,
        cnn_score=5,
        gan_score=2,
        metadata={"has_exif": True}
    )
    print(json.dumps(res1, indent=2))
    
    # Test case 2: High conflict (High ELA, Low CNN)
    print("\nTest 2: High conflict (High ELA, Low CNN)")
    res2 = await trae_agent_reasoning(
        ela_score=90,
        cnn_score=10,
        gan_score=5,
        metadata={"has_exif": False}
    )
    print(json.dumps(res2, indent=2))

    # Test case 3: Manipulated (High scores)
    print("\nTest 3: High scores (Manipulated)")
    res3 = await trae_agent_reasoning(
        ela_score=80,
        cnn_score=95,
        gan_score=90,
        metadata={"has_exif": False}
    )
    print(json.dumps(res3, indent=2))

if __name__ == "__main__":
    asyncio.run(test_reasoning())
