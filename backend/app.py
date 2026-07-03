from flask import Flask, request, jsonify, send_file, Response
from flask_cors import CORS
import io
import traceback
import base64
import json

from steganography import process_hide, process_reveal, process_hide_stream
from bfs_graph import generate_bfs_visualization_data
from audio_embed import hide_message_in_audio, extract_message_from_audio

app = Flask(__name__)
CORS(app)

@app.route('/api/hide', methods=['POST'])
def hide_api():
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'No image provided'}), 400
            
        image_file = request.files['image']
        password = request.form.get('password')
        prime = request.form.get('prime')
        message = request.form.get('message')
        
        # Roots format: x1,y1,x2,y2,x3,y3
        roots_str = request.form.get('roots')
        
        if not all([password, prime, message, roots_str]):
            return jsonify({'error': 'Missing required fields'}), 400
            
        coords = [int(x) for x in roots_str.split(',')]
        if len(coords) != 6:
            return jsonify({'error': 'Invalid roots format. Expected 3 coordinates.'}), 400
            
        roots = [(coords[i], coords[i+1]) for i in range(0, 6, 2)]
        
        image_bytes = image_file.read()
        
        stego_bytes, stats = process_hide(image_bytes, password, prime, message, roots)
        
        # We need to return both the image and the stats. 
        # A common way is to return JSON with base64 image, or just return image and send stats in headers.
        # Let's use JSON with base64 for simplicity since stats are rich.
        stego_base64 = base64.b64encode(stego_bytes).decode('utf-8')
        
        return jsonify({
            'success': True,
            'stego_image': f"data:image/png;base64,{stego_base64}",
            'stats': stats
        })
        
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        traceback.print_exc()
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/hide-stream', methods=['POST'])
def hide_stream_api():
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'No image provided'}), 400
            
        image_file = request.files['image']
        password = request.form.get('password')
        prime = request.form.get('prime')
        message = request.form.get('message')
        
        roots_str = request.form.get('roots')
        
        if not all([password, prime, message, roots_str]):
            return jsonify({'error': 'Missing required fields'}), 400
            
        coords = [int(x) for x in roots_str.split(',')]
        if len(coords) != 6:
            return jsonify({'error': 'Invalid roots format. Expected 3 coordinates.'}), 400
            
        roots = [(coords[i], coords[i+1]) for i in range(0, 6, 2)]
        
        image_bytes = image_file.read()
        
        def generate():
            try:
                for update in process_hide_stream(image_bytes, password, prime, message, roots):
                    yield f"data: {json.dumps(update)}\n\n"
            except Exception as e:
                traceback.print_exc()
                yield f"data: {json.dumps({'error': str(e)})}\n\n"
                
        return Response(generate(), mimetype='text/event-stream')
        
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        traceback.print_exc()
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/reveal', methods=['POST'])
def reveal_api():
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'No image provided'}), 400
            
        image_file = request.files['image']
        password = request.form.get('password')
        prime = request.form.get('prime')
        roots_str = request.form.get('roots')
        
        if not all([password, prime, roots_str]):
            return jsonify({'error': 'Missing required fields'}), 400
            
        coords = [int(x) for x in roots_str.split(',')]
        if len(coords) != 6:
            return jsonify({'error': 'Invalid roots format. Expected 3 coordinates.'}), 400
            
        roots = [(coords[i], coords[i+1]) for i in range(0, 6, 2)]
        
        image_bytes = image_file.read()
        
        message = process_reveal(image_bytes, password, prime, roots)
        
        return jsonify({
            'success': True,
            'message': message
        })
        
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        traceback.print_exc()
        return jsonify({'error': 'Internal server error or Decryption failed.'}), 500

@app.route('/api/bfs-demo', methods=['POST'])
def bfs_demo_api():
    """Returns visualization steps for a given grid and roots"""
    try:
        data = request.json
        width = data.get('width', 20)
        height = data.get('height', 20)
        roots = data.get('roots', [])
        
        # Convert list of lists to list of tuples
        roots = [(r[0], r[1]) for r in roots]
        
        vis_data = generate_bfs_visualization_data(width, height, roots)
        return jsonify(vis_data)
        
    except Exception as e:
        traceback.print_exc()
        return jsonify({'error': str(e)}), 400

@app.route('/api/hide-audio', methods=['POST'])
def hide_audio_api():
    try:
        if 'audio' not in request.files:
            return jsonify({'error': 'No audio provided'}), 400
            
        audio_file = request.files['audio']
        password = request.form.get('password')
        prime = request.form.get('prime')
        message = request.form.get('message')
        
        if not all([password, prime, message]):
            return jsonify({'error': 'Missing required fields'}), 400
            
        audio_bytes = audio_file.read()
        
        stego_bytes, stats = hide_message_in_audio(audio_bytes, password, prime, message)
        
        stego_base64 = base64.b64encode(stego_bytes).decode('utf-8')
        
        return jsonify({
            'success': True,
            'stego_audio': f"data:audio/wav;base64,{stego_base64}",
            'stats': stats
        })
        
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        traceback.print_exc()
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/reveal-audio', methods=['POST'])
def reveal_audio_api():
    try:
        if 'audio' not in request.files:
            return jsonify({'error': 'No audio provided'}), 400
            
        audio_file = request.files['audio']
        password = request.form.get('password')
        prime = request.form.get('prime')
        
        if not all([password, prime]):
            return jsonify({'error': 'Missing required fields'}), 400
            
        audio_bytes = audio_file.read()
        
        message = extract_message_from_audio(audio_bytes, password, prime)
        
        return jsonify({
            'success': True,
            'message': message
        })
        
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        traceback.print_exc()
        return jsonify({'error': 'Internal server error or Decryption failed.'}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
