import numpy as np
from PIL import Image
import io
import math
from typing import Tuple, List, Generator
from encryption import encrypt_message_aes, decrypt_message_aes
from bfs_graph import get_bfs_traversal, get_bfs_seed
from steganalysis import analyze_steganography

def calculate_mse(original_array: np.ndarray, stego_array: np.ndarray) -> float:
    orig = original_array.astype(np.float64)
    stego = stego_array.astype(np.float64)
    mse = np.mean((orig - stego) ** 2)
    return float(mse)

def calculate_psnr(mse: float) -> float:
    if mse == 0:
        return float('inf')
    max_pixel = 255.0
    psnr = 10 * math.log10((max_pixel ** 2) / mse)
    return float(psnr)

def calculate_capacity(width: int, height: int) -> int:
    """
    Capacity in bytes.
    Each pixel has 3 channels (R, G, B). We modify 1 LSB per channel.
    Total bits = width * height * 3
    Total bytes = (width * height * 3) // 8
    """
    return (width * height * 3) // 8

def embed_data(image_bytes: bytes, payload: bytes, roots: List[Tuple[int, int]], password: str, prime: str) -> Tuple[bytes, dict]:
    """
    Embeds payload into the image using BFS and LSB.
    """
    image = Image.open(io.BytesIO(image_bytes)).convert('RGB')
    pixels = np.array(image)
    original_pixels = np.copy(pixels)
    height, width, _ = pixels.shape
    
    # 32-bit integer representing payload length in bytes
    payload_len = len(payload)
    
    capacity = calculate_capacity(width, height)
    # We need 4 bytes for length + payload length
    required_bytes = 4 + payload_len
    if required_bytes > capacity:
        raise ValueError(f"Image capacity ({capacity} bytes) too small for payload ({required_bytes} bytes).")
        
    # Construct bit array
    # First 32 bits = length
    bits = []
    for i in range(32):
        bits.append((payload_len >> (31 - i)) & 1)
        
    for byte in payload:
        for i in range(8):
            bits.append((byte >> (7 - i)) & 1)
            
    bit_idx = 0
    total_bits = len(bits)
    
    # Scale roots from 20x20 grid to actual image dimensions
    scaled_roots = []
    for rx, ry in roots:
        scaled_roots.append((int((rx / 20.0) * width), int((ry / 20.0) * height)))
        
    # BFS Traversal
    traversal = get_bfs_traversal(width, height, scaled_roots, password, prime)
    visited_nodes = 0
    modified_pixels = 0
    
    heatmap_data = [] # Stores (x, y) of modified pixels
    
    for x, y in traversal:
        visited_nodes += 1
        pixel_modified = False
        
        for c in range(3): # R, G, B
            if bit_idx < total_bits:
                # Get current channel value
                val = int(pixels[y, x, c])
                
                # Clear LSB and set with our bit
                new_val = (val & ~1) | bits[bit_idx]
                
                if new_val != val:
                    pixels[y, x, c] = new_val
                    pixel_modified = True
                    
                bit_idx += 1
                
        if pixel_modified:
            modified_pixels += 1
            heatmap_data.append((x, y))
            
        if bit_idx >= total_bits:
            break
            
    # Save modified image
    stego_image = Image.fromarray(pixels.astype(np.uint8), 'RGB')
    out_io = io.BytesIO()
    # Save as PNG to avoid lossy compression breaking LSB
    stego_image.save(out_io, format='PNG')
    
    mse_val = calculate_mse(original_pixels, pixels)
    psnr_val = calculate_psnr(mse_val)
    
    steganalysis_results = analyze_steganography(original_pixels, pixels)
    modification_ratio = (modified_pixels / (width * height)) * 100
    
    stats = {
        "width": width,
        "height": height,
        "total_pixels": width * height,
        "capacity_bytes": capacity,
        "used_bytes": required_bytes,
        "nodes_visited": visited_nodes,
        "modified_pixels": modified_pixels,
        "modification_ratio": modification_ratio,
        "heatmap": heatmap_data,
        "traversal_seed": get_bfs_seed(password, prime),
        "roots": roots,
        "randomized_traversal": True,
        "mse": mse_val,
        "psnr": psnr_val,
        "steganalysis": steganalysis_results
    }
    
    return out_io.getvalue(), stats

def embed_data_stream(image_bytes: bytes, payload: bytes, roots: List[Tuple[int, int]], password: str, prime: str) -> Generator[dict, None, None]:
    import base64
    image = Image.open(io.BytesIO(image_bytes)).convert('RGB')
    pixels = np.array(image)
    original_pixels = np.copy(pixels)
    height, width, _ = pixels.shape
    
    payload_len = len(payload)
    capacity = calculate_capacity(width, height)
    required_bytes = 4 + payload_len
    if required_bytes > capacity:
        yield {"error": f"Image capacity ({capacity} bytes) too small for payload ({required_bytes} bytes)."}
        return
        
    bits = []
    for i in range(32):
        bits.append((payload_len >> (31 - i)) & 1)
    for byte in payload:
        for i in range(8):
            bits.append((byte >> (7 - i)) & 1)
            
    bit_idx = 0
    total_bits = len(bits)
    required_pixels = math.ceil(total_bits / 3.0)
    
    scaled_roots = []
    for rx, ry in roots:
        scaled_roots.append((int((rx / 20.0) * width), int((ry / 20.0) * height)))
        
    traversal = get_bfs_traversal(width, height, scaled_roots, password, prime)
    visited_nodes = 0
    modified_pixels = 0
    heatmap_data = []
    
    yield_step = max(10, required_pixels // 20)
    
    for x, y in traversal:
        visited_nodes += 1
        pixel_modified = False
        
        for c in range(3):
            if bit_idx < total_bits:
                val = int(pixels[y, x, c])
                new_val = (val & ~1) | bits[bit_idx]
                if new_val != val:
                    pixels[y, x, c] = new_val
                    pixel_modified = True
                bit_idx += 1
                
        if pixel_modified:
            modified_pixels += 1
            heatmap_data.append((int(x), int(y)))
            
        if visited_nodes % yield_step == 0 or visited_nodes == required_pixels:
            yield {
                "type": "progress",
                "visited": visited_nodes,
                "total": required_pixels,
                "current_x": int(x),
                "current_y": int(y)
            }
            
        if bit_idx >= total_bits:
            break
            
    stego_image = Image.fromarray(pixels.astype(np.uint8), 'RGB')
    out_io = io.BytesIO()
    stego_image.save(out_io, format='PNG')
    
    mse_val = calculate_mse(original_pixels, pixels)
    psnr_val = calculate_psnr(mse_val)
    steganalysis_results = analyze_steganography(original_pixels, pixels)
    modification_ratio = (modified_pixels / (width * height)) * 100
    
    stats = {
        "width": width,
        "height": height,
        "total_pixels": width * height,
        "capacity_bytes": capacity,
        "used_bytes": required_bytes,
        "nodes_visited": visited_nodes,
        "modified_pixels": modified_pixels,
        "modification_ratio": modification_ratio,
        "heatmap": heatmap_data,
        "traversal_seed": get_bfs_seed(password, prime),
        "roots": roots,
        "randomized_traversal": True,
        "mse": mse_val,
        "psnr": psnr_val,
        "steganalysis": steganalysis_results
    }
    
    stego_base64 = base64.b64encode(out_io.getvalue()).decode('utf-8')
    yield {
        "type": "complete",
        "stego_image": f"data:image/png;base64,{stego_base64}",
        "stats": stats
    }


def extract_data(image_bytes: bytes, roots: List[Tuple[int, int]], password: str, prime: str) -> bytes:
    """
    Extracts payload from stego image using BFS roots.
    """
    image = Image.open(io.BytesIO(image_bytes)).convert('RGB')
    pixels = np.array(image)
    height, width, _ = pixels.shape
    
    # Scale roots from 20x20 grid to actual image dimensions
    scaled_roots = []
    for rx, ry in roots:
        scaled_roots.append((int((rx / 20.0) * width), int((ry / 20.0) * height)))
        
    traversal = get_bfs_traversal(width, height, scaled_roots, password, prime)
    
    # Continuous bit generator to prevent offset bugs mid-pixel
    def bit_generator():
        for x, y in traversal:
            for c in range(3):
                yield int(pixels[y, x, c]) & 1

    bits_gen = bit_generator()
    
    # Extract first 32 bits for length
    len_bits = []
    try:
        for _ in range(32):
            len_bits.append(next(bits_gen))
    except StopIteration:
        raise ValueError("Failed to read payload length.")
        
    payload_len = 0
    for b in len_bits:
        payload_len = (payload_len << 1) | b
        
    # Basic sanity check on length
    if payload_len <= 0 or payload_len > calculate_capacity(width, height) - 4:
        raise ValueError(f"Invalid payload length detected: {payload_len}")
        
    # Extract payload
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
        
    return bytes(payload_bytes)

def process_hide(image_bytes: bytes, password: str, prime: str, message: str, roots: List[Tuple[int, int]]) -> Tuple[bytes, dict]:
    encrypted_payload = encrypt_message_aes(message, password, prime)
    stego_bytes, stats = embed_data(image_bytes, encrypted_payload, roots, password, prime)
    return stego_bytes, stats

def process_hide_stream(image_bytes: bytes, password: str, prime: str, message: str, roots: List[Tuple[int, int]]) -> Generator[dict, None, None]:
    encrypted_payload = encrypt_message_aes(message, password, prime)
    yield from embed_data_stream(image_bytes, encrypted_payload, roots, password, prime)

def process_reveal(image_bytes: bytes, password: str, prime: str, roots: List[Tuple[int, int]]) -> str:
    encrypted_payload = extract_data(image_bytes, roots, password, prime)
    message = decrypt_message_aes(encrypted_payload, password, prime)
    return message

if __name__ == "__main__":
    # Test block
    try:
        with open("test_cover.png", "rb") as f:
            img_bytes = f.read()
    except FileNotFoundError:
        print("test_cover.png not found. Please run create_test_image.py first.")
        exit(1)
        
    roots = [(1, 1), (5, 5), (10, 10)]
    stego_bytes, stats = process_hide(img_bytes, "mypassword", "17", "Hello World - Secret Message", roots)
    
    with open("test_stego.png", "wb") as f:
        f.write(stego_bytes)
        
    print("Embedded data successfully.")
    print(f"Stats: capacity={stats['capacity_bytes']} bytes, used={stats['used_bytes']} bytes")
    
    with open("test_stego.png", "rb") as f:
        stego_bytes_in = f.read()
        
    extracted_msg = process_reveal(stego_bytes_in, "mypassword", "17", roots)
    print(f"Extracted message: {extracted_msg}")
    assert extracted_msg == "Hello World - Secret Message"
    print("Steganography module tests passed.")
