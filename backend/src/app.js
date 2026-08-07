require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const routes = require('./routes');
const authRoutes = require('./routes/authRoutes');
const usuarioRoutes = require('./routes/usuarioRoutes');
const catalogRoutes = require('./routes/catalogRoutes');
const movimientoRoutes = require('./routes/movimientoRoutes');
const reporteRoutes = require('./routes/reporteRoutes');
const notFoundMiddleware = require('./middlewares/notFoundMiddleware');
const errorMiddleware = require('./middlewares/errorMiddleware');

const app = express();

app.use(cors());
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.use(routes);
app.use(authRoutes);
app.use(usuarioRoutes);
app.use(catalogRoutes);
app.use(movimientoRoutes);
app.use(reporteRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = app;
