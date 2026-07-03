import numpy as np
from scipy.io import wavfile
import io
import math
from encryption import encrypt_message_aes, decrypt_message_aes

def calculate_audio_capacity(num_samples: int) -> int:
    return num_samples // 8

def calculate_audio_metrics(original_samples: np.ndarray, stego_samples: np.ndarray):
    orig = original_samples.astype(np.float64)
    stego = stego_samples.astype(np.float64)
    
    mse = np.mean((orig - stego) ** 2)
    
    signal_power = np.sum(orig ** 2)
    noise_power = np.sum((orig - stego) ** 2)
    
    if noise_power == 0:
        snr = float('inf')
    else:
        snr = 10 * math.log10(signal_power / noise_power) if signal_power > 0 else 0.0
        
    return float(mse), float(snr)

def hide_message_in_audio(audio_bytes: bytes, password: str, prime: str, message: str):
    encrypted_payload = encrypt_message_aes(message, password, prime)
    payload_len = len(encrypted_payload)
    
    try:
        rate, original_data = wavfile.read(io.BytesIO(audio_bytes))
    except Exception as e:
        raise ValueError(f"Invalid WAV file format: {e}")
        
    if not np.issubdtype(original_data.dtype, np.integer):
        raise ValueError(f"Audio is not in an integer format (detected {original_data.dtype}). LSB embedding requires integer PCM data.")
        
    # We create a strict copy so the original data remains completely untouched in memory
    stego_data = original_data.copy()
    flat_stego_data = stego_data.reshape(-1)
    
    capacity = calculate_audio_capacity(len(flat_stego_data))
    required_bytes = 4 + payload_len
    
    if required_bytes > capacity:
        raise ValueError(f"Audio capacity ({capacity} bytes) too small for payload ({required_bytes} bytes).")
        
    bits = []
    # 32-bit length
    for i in range(32):
        bits.append((payload_len >> (31 - i)) & 1)
        
    for byte in encrypted_payload:
        for i in range(8):
            bits.append((byte >> (7 - i)) & 1)
            
    total_bits = len(bits)
    modified_samples = 0
    
    for i in range(total_bits):
        val = int(flat_stego_data[i])
        new_val = (val & ~1) | bits[i]
        if new_val != val:
            flat_stego_data[i] = new_val
            modified_samples += 1
            
    # flat_stego_data is a view into stego_data, so stego_data is modified
    out_io = io.BytesIO()
    wavfile.write(out_io, rate, stego_data)
        
    mse_val, snr_val = calculate_audio_metrics(original_data, stego_data)
    
    stats = {
        "total_samples": len(flat_stego_data),
        "capacity_bytes": capacity,
        "used_bytes": required_bytes,
        "modified_samples": modified_samples,
        "mse": mse_val,
        "snr": snr_val
    }
    
    return out_io.getvalue(), stats

def extract_message_from_audio(audio_bytes: bytes, password: str, prime: str):
    try:
        rate, data = wavfile.read(io.BytesIO(audio_bytes))
    except Exception as e:
        raise ValueError(f"Invalid WAV file format: {e}")
        
    if not np.issubdtype(data.dtype, np.integer):
        raise ValueError(f"Audio is not in an integer format (detected {data.dtype}). LSB extraction requires integer PCM data.")
        
    flat_data = data.reshape(-1)
    
    def bit_generator():
        for sample in flat_data:
            yield int(sample) & 1
            
    bits_gen = bit_generator()
    
    len_bits = []
    try:
        for _ in range(32):
            len_bits.append(next(bits_gen))
    except StopIteration:
        raise ValueError("Failed to read payload length.")
        
    payload_len = 0
    for b in len_bits:
        payload_len = (payload_len << 1) | b
        
    if payload_len <= 0 or payload_len > calculate_audio_capacity(len(flat_data)) - 4:
        raise ValueError(f"Invalid payload length detected: {payload_len}")
        
    payload_bits = []
    try:
        for _ in range(payload_len * 8):
            payload_bits.append(next(bits_gen))
    except StopIteration:
        raise ValueError("Incomplete payload extracted.")
        
    payload_bytes = bytearray()
    for i in range(0, len(payload_bits), 8):
        byte_val = 0
        for j in range(8):
            byte_val = (byte_val << 1) | payload_bits[i + j]
        payload_bytes.append(byte_val)
        
    message = decrypt_message_aes(bytes(payload_bytes), password, prime)
    return message

if __name__ == "__main__":
    # Test script for audio embedding
    print("Testing Audio Steganography module...")
    
    # Create a dummy WAV file
    sample_rate = 44100
    duration = 1.0 # seconds
    t = np.linspace(0, duration, int(sample_rate * duration), False)
    # 440 Hz sine wave
    note = np.sin(440 * t * 2 * np.pi)
    audio = (note * 32767 / np.max(np.abs(note))).astype(np.int16)
    
    dummy_io = io.BytesIO()
    with wave.open(dummy_io, 'wb') as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sample_rate)
        wav.writeframes(audio.tobytes())
        
    dummy_wav_bytes = dummy_io.getvalue()
    
    password = "testpassword"
    prime = "17"
    secret_message = "This is a secret message hidden in an audio file."
    
    print("Hiding message...")
    stego_wav_bytes, stats = hide_message_in_audio(dummy_wav_bytes, password, prime, secret_message)
    print("Stats:", stats)
    
    print("Extracting message...")
    extracted_message = extract_message_from_audio(stego_wav_bytes, password, prime)
    print("Extracted:", extracted_message)
    
    assert extracted_message == secret_message
    print("Audio module tests passed.")
