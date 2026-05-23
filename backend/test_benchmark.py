import requests
import json

def test_benchmark():
    url = "http://127.0.0.1:8000/api/v1/benchmark"
    payload = {
        "dataset_url": "https://www.kaggle.com/datasets/timesler/faceforensics"
    }
    
    try:
        response = requests.post(url, json=payload)
        if response.status_code == 200:
            print("Benchmark Test Passed!")
            print(json.dumps(response.json(), indent=2))
        else:
            print(f"Benchmark Test Failed with status code: {response.status_code}")
            print(response.text)
    except Exception as e:
        print(f"Error connecting to server: {e}")

if __name__ == "__main__":
    test_benchmark()
