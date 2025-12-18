// public/script.js

// 1. Load the map when page starts
loadSnippets();

async function saveSnippet() {
  const title = document.getElementById('titleInput').value;
  const content = document.getElementById('contentInput').value;

  if (!title || !content) return;

  await fetch('/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, content }),
  });

  // Clear inputs and reload
  document.getElementById('titleInput').value = '';
  document.getElementById('contentInput').value = '';
  loadSnippets();
}

async function loadSnippets() {
  const response = await fetch('/snippets');
  const files = await response.json();
  const listDiv = document.getElementById('snippetList');

  listDiv.innerHTML = '';

  files.forEach((file) => {
    const div = document.createElement('div');
    div.className = 'snippet-node';
    div.style.display = 'flex';
    div.style.justifyContent = 'space-between';
    div.style.alignItems = 'center';

    const titleSpan = document.createElement('span');
    titleSpan.innerText = file;
    titleSpan.style.cursor = 'pointer';
    titleSpan.style.flexGrow = '1';
    titleSpan.onclick = () => loadContent(file);

    const deleteBtn = document.createElement('button');
    deleteBtn.innerText = '🗑️';
    deleteBtn.style.width = 'auto';
    deleteBtn.style.padding = '5px';
    deleteBtn.style.marginLeft = '10px';
    deleteBtn.style.backgroundColor = '#d9534f';

    deleteBtn.onclick = async (e) => {
      e.stopPropagation();
      if (confirm(`Are you sure you want to delete "${file}"?`)) {
        await fetch(`/snippets/${file}`, { method: 'DELETE' });
        loadSnippets();
      }
    };

    div.appendChild(titleSpan);
    div.appendChild(deleteBtn);
    listDiv.appendChild(div);
  });
}

async function loadContent(filename) {
  const response = await fetch(`/snippets/${filename}`);
  const text = await response.text();
  document.getElementById('contentInput').value = text;
  document.getElementById('titleInput').value = filename.replace('.txt', '');
}
