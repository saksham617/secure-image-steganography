import hashlib
import os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.exceptions import InvalidTag

def generate_key(password: str, prime: str) -> bytes:
    """
    Generates a 32-byte key using SHA-256 hash of password and prime number.
    """
    data = (password + str(prime)).encode('utf-8')
    return hashlib.sha256(data).digest()

def encrypt_message_aes(message: str, password: str, prime: str) -> bytes:
    """
    Adds marker and encrypts the message using AES-256-GCM.
    Marker format: STEG_<prime>_
    Returns: IV + encrypted payload
    """
    marker = f"STEG_{prime}_"
    payload = (marker + message).encode('utf-8')
    key = generate_key(password, prime)
    
    aesgcm = AESGCM(key)
    iv = os.urandom(12)
    ciphertext = aesgcm.encrypt(iv, payload, None)
    
    return iv + ciphertext

def decrypt_message_aes(encrypted_data: bytes, password: str, prime: str) -> str:
    """
    Decrypts the message and verifies the marker using AES-256-GCM.
    Returns the original message if successful, or raises ValueError.
    """
    if len(encrypted_data) < 12:
        raise ValueError("Decryption failed: Corrupted payload.")
        
    iv = encrypted_data[:12]
    ciphertext = encrypted_data[12:]
    key = generate_key(password, prime)
    
    aesgcm = AESGCM(key)
    try:
        decrypted_bytes = aesgcm.decrypt(iv, ciphertext, None)
    except InvalidTag:
        raise ValueError("Decryption failed: Invalid password, incorrect prime, or corrupted payload.")
        
    try:
        decrypted_text = decrypted_bytes.decode('utf-8')
    except UnicodeDecodeError:
        raise ValueError("Decryption failed: Invalid characters decoded.")
        
    marker = f"STEG_{prime}_"
    if not decrypted_text.startswith(marker):
        raise ValueError("Decryption failed: Marker not found or incorrect.")
        
    return decrypted_text[len(marker):]

if __name__ == "__main__":
    # Test
    pwd = "mysecretpassword"
    pr = "17"
    msg = "This is a highly secret message!"
    
    enc = encrypt_message_aes(msg, pwd, pr)
    print("Encrypted:", enc)
    
    dec = decrypt_message_aes(enc, pwd, pr)
    print("Decrypted:", dec)
    assert msg == dec
    
    # Test error handling
    try:
        decrypt_message_aes(enc, "wrongpassword", pr)
        assert False, "Should have thrown ValueError"
    except ValueError as e:
        print("Caught expected error for wrong password:", e)
        
    try:
        decrypt_message_aes(enc, pwd, "19")
        assert False, "Should have thrown ValueError"
    except ValueError as e:
        print("Caught expected error for wrong prime:", e)
        
    print("Encryption module tests passed.")
