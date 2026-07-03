import numpy as np

def generate_histogram(image_array: np.ndarray):
    """Generates RGB histograms for the image array."""
    hist_r, _ = np.histogram(image_array[:,:,0].flatten(), bins=256, range=(0, 256))
    hist_g, _ = np.histogram(image_array[:,:,1].flatten(), bins=256, range=(0, 256))
    hist_b, _ = np.histogram(image_array[:,:,2].flatten(), bins=256, range=(0, 256))
    return hist_r, hist_g, hist_b

def calculate_histogram_difference(orig_hist_rgb, stego_hist_rgb, total_pixels):
    """Calculates absolute and average differences between original and stego histograms."""
    r_diff = int(np.sum(np.abs(orig_hist_rgb[0] - stego_hist_rgb[0])))
    g_diff = int(np.sum(np.abs(orig_hist_rgb[1] - stego_hist_rgb[1])))
    b_diff = int(np.sum(np.abs(orig_hist_rgb[2] - stego_hist_rgb[2])))
    
    total_diff = r_diff + g_diff + b_diff
    # Average difference percentage over total channels * pixels
    avg_percentage = (total_diff / (3 * total_pixels)) * 100
    
    return {
        "red_difference": r_diff,
        "green_difference": g_diff,
        "blue_difference": b_diff,
        "average_percentage": avg_percentage
    }

def calculate_chi_square(orig_hist_rgb, stego_hist_rgb):
    """Calculates chi-square score comparing the stego histogram to the expected (original) histogram."""
    total_chi = 0.0
    for i in range(3):
        # To avoid division by zero, add a small epsilon to the original histogram
        # Expected = original, Observed = stego
        expected = orig_hist_rgb[i].astype(np.float64) + 1e-10
        observed = stego_hist_rgb[i].astype(np.float64)
        
        # We manually compute it because scipy.stats.chisquare might complain about 0s or sum mismatch due to epsilon
        chi_sq = np.sum(((observed - expected) ** 2) / expected)
        total_chi += chi_sq
        
    return total_chi

def generate_recharts_data(orig_hist_rgb, stego_hist_rgb):
    """Generates a JSON-friendly array of 256 intensity objects for Recharts."""
    data = []
    for i in range(256):
        data.append({
            "intensity": i,
            "orig_r": int(orig_hist_rgb[0][i]),
            "steg_r": int(stego_hist_rgb[0][i]),
            "orig_g": int(orig_hist_rgb[1][i]),
            "steg_g": int(stego_hist_rgb[1][i]),
            "orig_b": int(orig_hist_rgb[2][i]),
            "steg_b": int(stego_hist_rgb[2][i]),
        })
    return data

def analyze_steganography(original_pixels: np.ndarray, stego_pixels: np.ndarray) -> dict:
    height, width, _ = original_pixels.shape
    total_pixels = height * width
    
    orig_hist = generate_histogram(original_pixels)
    stego_hist = generate_histogram(stego_pixels)
    
    hist_diff = calculate_histogram_difference(orig_hist, stego_hist, total_pixels)
    chi_sq = calculate_chi_square(orig_hist, stego_hist)
    recharts_data = generate_recharts_data(orig_hist, stego_hist)
    
    return {
        "histogram_difference": hist_diff,
        "chi_square": chi_sq,
        "histogram_data": recharts_data
    }
