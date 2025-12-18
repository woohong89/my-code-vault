const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = 3000;

// Helper function to recursively get all files in a directory
function getAllFiles(dirPath, arrayOfFiles = [], relativePath = '') {
  const files = fs.readdirSync(dirPath);

  files.forEach((file) => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      arrayOfFiles = getAllFiles(fullPath, arrayOfFiles, path.join(relativePath, file));
    } else {
      arrayOfFiles.push(path.join(relativePath, file));
    }
  });

  return arrayOfFiles;
}

// Helper function to search for a file across subdirectories
function findFileInSnippets(filename) {
  const snippetsPath = path.join(__dirname, 'snippets');
  const allFiles = getAllFiles(snippetsPath);

  for (const file of allFiles) {
    if (path.basename(file) === filename || file === filename) {
      return path.join(snippetsPath, file);
    }
  }
  return null;
}

// 1. Setup the "Mailroom" to understand incoming data
// This line allows the server to read JSON data (text) sent from the website
app.use(express.json());

// 2. Serve the Website (The Face)
// This tells the server: "If anyone asks, show them the files in the 'public' folder"
app.use(express.static('public'));

// 3. The "Save" Command (The Logic)
// When the website sends a message to '/save', do this:
app.post('/save', (req, res) => {
  // Get the title, content, and optional category
  const { title, content, category } = req.body;

  // Create a safe filename (replace spaces with dashes)
  const safeTitle = title.replace(/[^a-z0-9]/gi, '-').toLowerCase();
  const filename = `${safeTitle}.txt`;

  // Define where to save it (in a 'snippets' folder or subfolder)
  let folderPath = path.join(__dirname, 'snippets');

  // If category is provided, save to that subfolder
  if (category) {
    folderPath = path.join(folderPath, category);
  }

  const filePath = path.join(folderPath, filename);

  // Check if the folder exists, if not, create it!
  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath, { recursive: true });
  }

  // Write the file to your computer
  fs.writeFile(filePath, content, (err) => {
    if (err) {
      console.error('Error saving file:', err);
      res.status(500).send('Failed to save');
    } else {
      console.log(`Saved new snippet: ${category ? category + '/' : ''}${filename}`);
      res.send('Snippet saved successfully!');
    }
  });
});

// NEW: The "Get Inventory" Command (Updated for nested structure)
// When the website asks for '/snippets', list all the files recursively
app.get('/snippets', (req, res) => {
  const folderPath = path.join(__dirname, 'snippets');

  // Check if folder exists
  if (!fs.existsSync(folderPath)) {
    return res.json([]); // Return empty list if no folder
  }

  try {
    // Get all files recursively with their relative paths
    const files = getAllFiles(folderPath);
    // Send the list of file paths back to the website
    res.json(files);
  } catch (err) {
    console.error('Error reading snippets:', err);
    res.status(500).send('Unable to scan directory');
  }
});

// NEW: Read a specific file (Updated to search recursively)
app.get('/snippets/:filename(*)', (req, res) => {
  const filename = req.params.filename;

  // Try to find the file in the snippets directory or subdirectories
  const filepath = findFileInSnippets(filename);

  if (!filepath || !fs.existsSync(filepath)) {
    return res.status(404).send('File not found');
  }

  fs.readFile(filepath, 'utf8', (err, data) => {
    if (err) {
      console.error('Error reading file:', err);
      return res.status(500).send('Error reading file');
    }
    res.send(data);
  });
});

// NEW: Get all project roadmaps
app.get('/projects', (req, res) => {
  const folderPath = path.join(__dirname, 'projects');

  // Check if folder exists
  if (!fs.existsSync(folderPath)) {
    return res.json([]); // Return empty list if no folder
  }

  fs.readdir(folderPath, (err, files) => {
    if (err) {
      console.error('Error reading projects:', err);
      return res.status(500).send('Unable to scan projects directory');
    }
    // Filter only JSON files
    const jsonFiles = files.filter(file => file.endsWith('.json'));
    res.json(jsonFiles);
  });
});

// NEW: Read a specific project file
app.get('/projects/:filename', (req, res) => {
  const filepath = path.join(__dirname, 'projects', req.params.filename);

  if (!fs.existsSync(filepath)) {
    return res.status(404).send('Project not found');
  }

  fs.readFile(filepath, 'utf8', (err, data) => {
    if (err) {
      console.error('Error reading project file:', err);
      return res.status(500).send('Error reading project file');
    }
    try {
      const jsonData = JSON.parse(data);
      res.json(jsonData);
    } catch (parseErr) {
      console.error('Error parsing JSON:', parseErr);
      res.status(500).send('Error parsing project file');
    }
  });
});

// 4. Open for Business
app.listen(PORT, () => {
  console.log(`✅ Code Vault is running at http://localhost:${PORT}`);
});
``;
