import hashlib
import random
from collections import deque
from typing import List, Tuple, Generator, Optional

import numpy as np

def get_bfs_seed(password: str, prime: str) -> int:
    hash_bytes = hashlib.sha256((password + str(prime)).encode('utf-8')).digest()
    return int.from_bytes(hash_bytes[:8], byteorder='big')

def get_bfs_traversal(width: int, height: int, roots: List[Tuple[int, int]], password: str = "", prime: str = "") -> Generator[Tuple[int, int], None, None]:
    """
    Performs a Breadth First Search traversal on a grid of size width x height.
    Starts from the specified root coordinates.
    Yields (x, y) coordinates in BFS order.
    """
    visited = np.zeros((width, height), dtype=bool)
    queue = deque()
    
    # Initialize queue with roots
    for root in roots:
        x, y = root
        if 0 <= x < width and 0 <= y < height:
            if not visited[x, y]:
                queue.append(root)
                visited[x, y] = True
            
    # Directions: Up, Down, Left, Right
    base_directions = [(0, -1), (0, 1), (-1, 0), (1, 0)]
    
    if password and prime:
        seed = get_bfs_seed(password, prime)
        rng = random.Random(seed)
    else:
        rng = None
    
    while queue:
        x, y = queue.popleft()
        yield (x, y)
        
        directions = base_directions[:]
        if rng:
            rng.shuffle(directions)
            
        for dx, dy in directions:
            nx, ny = x + dx, y + dy
            
            if 0 <= nx < width and 0 <= ny < height:
                if not visited[nx, ny]:
                    visited[nx, ny] = True
                    queue.append((nx, ny))

def generate_bfs_visualization_data(width: int, height: int, roots: List[Tuple[int, int]], password: str = "", prime: str = "", max_steps: int = 400) -> dict:
    """
    Generates step-by-step BFS data for frontend visualization.
    Only meant for small grids (e.g., 20x20).
    """
    visited = set()
    queue = deque()
    
    for root in roots:
        if 0 <= root[0] < width and 0 <= root[1] < height:
            queue.append(root)
            visited.add(root)
            
    base_directions = [(0, -1), (0, 1), (-1, 0), (1, 0)]
    
    if password and prime:
        seed = get_bfs_seed(password, prime)
        rng = random.Random(seed)
    else:
        rng = None
        
    steps = []
    level = 0
    nodes_visited = 0
    
    # Snapshot function
    def make_snapshot(current_node, q):
        return {
            "current": current_node,
            "queue": list(q),
            "visited": list(visited)
        }
    
    steps.append(make_snapshot(None, queue))
    
    while queue and len(steps) < max_steps:
        x, y = queue.popleft()
        nodes_visited += 1
        
        # We record the step when a node becomes 'current'
        steps.append(make_snapshot((x, y), queue))
        
        directions = base_directions[:]
        if rng:
            rng.shuffle(directions)
            
        for dx, dy in directions:
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height:
                if (nx, ny) not in visited:
                    visited.add((nx, ny))
                    queue.append((nx, ny))
                    
        # Record after enqueueing neighbors
        steps.append(make_snapshot((x, y), queue))
                    
    return {
        "width": width,
        "height": height,
        "roots": roots,
        "steps": steps,
        "total_visited": nodes_visited
    }

if __name__ == "__main__":
    # Test
    w, h = 5, 5
    rts = [(2, 2), (0, 0)]
    order1 = list(get_bfs_traversal(w, h, rts, "pass1", "17"))
    order2 = list(get_bfs_traversal(w, h, rts, "pass2", "17"))
    order3 = list(get_bfs_traversal(w, h, rts, "pass1", "17"))
    
    print(f"Total nodes: {len(order1)}")
    print(f"Order 1 (pass1): {order1[:5]}")
    print(f"Order 2 (pass2): {order2[:5]}")
    
    assert len(order1) == w * h
    assert order1 != order2, "Different passwords should yield different paths"
    assert order1 == order3, "Same passwords should yield identical paths"
    
    print("BFS module tests passed.")
