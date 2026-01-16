const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('<h1>Admin UI placeholder</h1>'));
app.listen(3001, () => console.log('Admin UI on 3001'));
