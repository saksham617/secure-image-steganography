from PIL import Image
import os

img = Image.new('RGB', (200, 200), color = 'red')
img.save('test_cover.png')
print("Test cover image created at:", os.path.abspath('test_cover.png'))
