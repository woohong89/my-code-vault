const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = 3000;

// --- CONFIGURATION ---
const roadmapPath = path.join(__dirname, 'roadmap.json');

// --- HELPER FUNCTIONS ---

// Recursive function to get all files
function getAllFiles(dirPath, arrayOfFiles = [], relativePath = '') {
  if (!fs.existsSync(dirPath)) return [];

  const files = fs.readdirSync(dirPath);

  files.forEach((file) => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      arrayOfFiles = getAllFiles(
        fullPath,
        arrayOfFiles,
        path.join(relativePath, file)
      );
    } else {
      arrayOfFiles.push(path.join(relativePath, file));
    }
  });

  return arrayOfFiles;
}

// Helper to find a file even in subfolders
function findFileInSnippets(filename) {
  // Decode the filename just in case URL characters are stuck in there
  filename = decodeURIComponent(filename);

  const snippetsPath = path.join(__dirname, 'snippets');
  if (!fs.existsSync(snippetsPath)) return null;

  const allFiles = getAllFiles(snippetsPath);

  for (const file of allFiles) {
    // Check for match (handles windows/mac slashes)
    if (
      file === filename ||
      file.endsWith(path.sep + filename) ||
      file === filename.replace(/\//g, path.sep)
    ) {
      return path.join(snippetsPath, file);
    }
  }
  return null;
}

// --- MIDDLEWARE ---
app.use(express.json());
app.use(express.static('public'));

// --- ROUTES ---

// 1. SAVE SNIPPET
app.post('/save', (req, res) => {
  const { title, content, category } = req.body;
  const safeTitle = title.replace(/[^a-z0-9]/gi, '-').toLowerCase();
  const filename = `${safeTitle}.txt`;

  let folderPath = path.join(__dirname, 'snippets');
  if (category) {
    folderPath = path.join(folderPath, category);
  }

  const filePath = path.join(folderPath, filename);

  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath, { recursive: true });
  }

  fs.writeFile(filePath, content, (err) => {
    if (err) {
      console.error('Error saving file:', err);
      res.status(500).send('Failed to save');
    } else {
      console.log(`Saved: ${filename}`);
      res.send('Snippet saved successfully!');
    }
  });
});

// 2. LIST FILES
app.get('/snippets', (req, res) => {
  const folderPath = path.join(__dirname, 'snippets');
  try {
    const files = getAllFiles(folderPath);
    res.json(files);
  } catch (err) {
    console.error(err);
    res.json([]);
  }
});

// 3. ROADMAP (PLAYLIST) - SAVE ORDER
app.post('/roadmap', (req, res) => {
  const newOrder = req.body;
  fs.writeFile(roadmapPath, JSON.stringify(newOrder, null, 2), (err) => {
    if (err) {
      console.error('Error saving roadmap:', err);
      return res.status(500).send('Error saving roadmap');
    }
    res.send('Roadmap updated');
  });
});

// 4. ROADMAP (PLAYLIST) - GET ORDER
app.get('/roadmap', (req, res) => {
  if (fs.existsSync(roadmapPath)) {
    fs.readFile(roadmapPath, 'utf8', (err, data) => {
      if (err) return res.json([]);
      try {
        res.json(JSON.parse(data));
      } catch (e) {
        res.json([]);
      }
    });
  } else {
    res.json([]);
  }
});

// 5. READ FILE (Using Bulletproof Regex)
app.get(/^\/snippets\/(.+)/, (req, res) => {
  const filename = req.params[0];
  const filepath = findFileInSnippets(filename);

  if (!filepath || !fs.existsSync(filepath)) {
    return res.status(404).send('File not found');
  }

  fs.readFile(filepath, 'utf8', (err, data) => {
    if (err) return res.status(500).send('Error reading file');
    res.send(data);
  });
});

// 6. DELETE FILE (Using Bulletproof Regex)
app.delete(/^\/snippets\/(.+)/, (req, res) => {
  const filename = req.params[0];
  const filepath = findFileInSnippets(filename);

  if (!filepath) {
    return res.status(404).send('File not found to delete');
  }

  fs.unlink(filepath, (err) => {
    if (err) {
      console.error('Error deleting file:', err);
      return res.status(500).send('Could not delete file');
    }
    console.log(`🗑️ Deleted: ${filename}`);
    res.send('File deleted successfully');
  });
});

// START SERVER
app.listen(PORT, () => {
  console.log(`✅ Code Vault is running at http://localhost:${PORT}`);
});
