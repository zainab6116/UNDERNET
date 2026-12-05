require('./config/env');
require('./config/db');

const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`UNDERNET server running on port ${PORT}`);
});