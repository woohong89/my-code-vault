// public/script.js

// Variable to store the dragging item (Global)
let dragSrcEl = null;

// 1. Load the map immediately when page starts
loadSnippets();

// --- SAVE FUNCTION ---
async function saveSnippet() {
  const title = document.getElementById('titleInput').value;
  const content = document.getElementById('contentInput').value;

  if (!title || !content) {
    alert('Please enter a title and content!');
    return;
  }

  await fetch('/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, content }),
  });

  // Clear inputs and reload the list
  document.getElementById('titleInput').value = '';
  document.getElementById('contentInput').value = '';
  loadSnippets();
}

// --- LOAD LIST FUNCTION ---
async function loadSnippets() {
  const listDiv = document.getElementById('snippetList');
  listDiv.innerHTML = ''; // Clear list

  // 1. Get the raw files
  const fileResponse = await fetch('/snippets');
  let files = await fileResponse.json();

  // 2. Get the saved "Playlist" order
  const mapResponse = await fetch('/roadmap');
  const savedOrder = await mapResponse.json();

  // 3. Sort files based on the playlist
  if (savedOrder.length > 0) {
    files.sort((a, b) => {
      const indexA = savedOrder.indexOf(a);
      const indexB = savedOrder.indexOf(b);
      if (indexA !== -1 && indexB !== -1) return indexA - indexB;
      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;
      return 0;
    });
  }

  // 4. Render the list with Drag Events
  files.forEach((file) => {
    const div = document.createElement('div');
    div.className = 'snippet-node';
    div.setAttribute('draggable', 'true');
    div.setAttribute('data-filename', file);

    div.style.display = 'flex';
    div.style.justifyContent = 'space-between';
    div.style.alignItems = 'center';

    div.innerHTML = `
            <span style="cursor:grab; margin-right:10px; font-size:1.2em;">☰</span>
            <span class="title-span" style="flex-grow:1; cursor:pointer;">${file}</span>
            <button class="delete-btn" style="background:#d9534f; border:none; color:white; padding:5px; border-radius:3px; cursor:pointer;">🗑️</button>
        `;

    // Click to Load
    div.querySelector('.title-span').onclick = () => loadContent(file);

    // Click to Delete
    div.querySelector('.delete-btn').onclick = async (e) => {
      e.stopPropagation();
      if (confirm(`Delete "${file}"?`)) {
        await fetch(`/snippets/${encodeURIComponent(file)}`, {
          method: 'DELETE',
        });
        loadSnippets();
      }
    };

    // Add Drag Listeners
    div.addEventListener('dragstart', handleDragStart);
    div.addEventListener('dragover', handleDragOver);
    div.addEventListener('drop', handleDrop);
    div.addEventListener('dragend', handleDragEnd);

    listDiv.appendChild(div);
  });
}

// --- LOAD CONTENT FUNCTION (Was missing!) ---
async function loadContent(filename) {
  // We use encodeURIComponent to handle spaces/symbols in URL
  const response = await fetch(`/snippets/${encodeURIComponent(filename)}`);
  if (response.ok) {
    const text = await response.text();
    document.getElementById('contentInput').value = text;
    document.getElementById('titleInput').value = filename.replace('.txt', '');
  } else {
    alert('Error loading file');
  }
}

// --- DRAG EVENT HELPERS ---
function handleDragStart(e) {
  this.style.opacity = '0.4';
  dragSrcEl = this;
  e.dataTransfer.effectAllowed = 'move';
}

function handleDragOver(e) {
  if (e.preventDefault) e.preventDefault();
  return false;
}

function handleDrop(e) {
  e.stopPropagation();
  if (dragSrcEl !== this) {
    // Swap visual elements
    let list = document.getElementById('snippetList');
    // If dragging down vs up, we might need simple logic, but insertBefore works for basic sorting
    // To be precise, we insert the dragged item *before* the item we dropped on
    list.insertBefore(dragSrcEl, this);

    saveRoadmapOrder();
  }
  return false;
}

function handleDragEnd(e) {
  this.style.opacity = '1';
}

async function saveRoadmapOrder() {
  const listItems = document.querySelectorAll('.snippet-node');
  const newOrder = [];
  listItems.forEach((item) => {
    newOrder.push(item.getAttribute('data-filename'));
  });

  await fetch('/roadmap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(newOrder),
  });
}
