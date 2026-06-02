const dotenv = require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const verifyToken = require('./middleware/auth');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');

const app = express();

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});


// SWAGGER CONFIG

const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: ' Reservation API',
            version: '1.0.0',
            description: 'API untuk manajemen reservasi restoran. Login dulu untuk dapat token JWT, lalu klik tombol **Authorize**  di atas.',
        },
        servers: [{ url: process.env.BASE_URL || 'http://localhost:8000' }],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                },
            },
            schemas: {
                Reservation: {
                    type: 'object',
                    properties: {
                        id: { type: 'integer', example: 1 },
                        nama_cust: { type: 'string', example: 'Budi Santoso' },
                        tanggal: { type: 'string', format: 'date', example: '2025-06-15' },
                        waktu: { type: 'string', example: '19:00' },
                        jumlah_orang: { type: 'integer', example: 4 },
                        baby_chair_qty: { type: 'integer', example: 1 },
                        no_hp: { type: 'string', example: '08123456789' },
                    },
                },
                ReservationInput: {
                    type: 'object',
                    required: ['nama_cust', 'tanggal', 'waktu', 'jumlah_orang', 'baby_chair_qty', 'no_hp'],
                    properties: {
                        nama_cust: { type: 'string', example: 'Budi Santoso' },
                        tanggal: { type: 'string', format: 'date', example: '2025-06-15' },
                        waktu: { type: 'string', example: '19:00' },
                        jumlah_orang: { type: 'integer', example: 4 },
                        baby_chair_qty: { type: 'integer', example: 1 },
                        no_hp: { type: 'string', example: '08123456789' },
                    },
                },
                UserRegister: {
                    type: 'object',
                    required: ['username', 'password'],
                    properties: {
                        username: { type: 'string', example: 'admin_budi' },
                        password: { type: 'string', example: 'password123' },
                        role: { type: 'string', enum: ['admin', 'staff'], example: 'staff' },
                    },
                },
                UserLogin: {
                    type: 'object',
                    required: ['username', 'password'],
                    properties: {
                        username: { type: 'string', example: 'admin_budi' },
                        password: { type: 'string', example: 'password123' },
                    },
                },
                ErrorResponse: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean', example: false },
                        message: { type: 'string', example: 'Terjadi kesalahan server' },
                    },
                },
            },
        },
        tags: [
            { name: 'Auth', description: 'Registrasi dan login user' },
            { name: 'Reservation', description: 'CRUD data reservasi' },
        ],
    },
    apis: ['./server.js'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    swaggerOptions: { persistAuthorization: true },
}));
app.get('/', (req, res) => res.redirect('/api-docs'));


// MIDDLEWARE
app.use(express.json());

// ROUTES

/**
 * @swagger
 * /api/reservation:
 *   get:
 *     summary: Ambil semua data reservasi
 *     tags: [Reservation]
 *     responses:
 *       200:
 *         description: Berhasil mengambil data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Reservation'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
app.get('/api/reservation', verifyToken , async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM reservation');
        res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
        console.error('gagal ambil data', error);
        res.status(500).json({ success: false, message: 'terjadi kesalahan server' });
    }
});

/**
 * @swagger
 * /api/reservation:
 *   post:
 *     summary: Tambah reservasi baru
 *     tags: [Reservation]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ReservationInput'
 *     responses:
 *       201:
 *         description: Reservasi berhasil ditambahkan
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: customer berhasil ditambah
 *                 data:
 *                   $ref: '#/components/schemas/Reservation'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
app.post('/api/reservation', async (req, res) => {
    try {
        const { nama_cust, tanggal, waktu, jumlah_orang, baby_chair_qty, no_hp } = req.body;
        const result = await pool.query(
            'INSERT INTO reservation(nama_cust, tanggal, waktu, jumlah_orang, baby_chair_qty, no_hp) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
            [nama_cust, tanggal, waktu, jumlah_orang, baby_chair_qty, no_hp]
        );
        res.status(201).json({ success: true, data: result.rows[0], message: 'customer berhasil ditambah' });
    } catch (error) {
        console.error('gagal masukin data', error);
        res.status(500).json({ success: false, message: 'server bermasalah' });
    }
});

/**
 * @swagger
 * /api/reservation/register:
 *   post:
 *     summary: Registrasi user baru
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UserRegister'
 *     responses:
 *       201:
 *         description: User berhasil didaftarkan
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: user berhasil didaftarkan
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     username:
 *                       type: string
 *                       example: admin_budi
 *                     role:
 *                       type: string
 *                       example: staff
 *       400:
 *         description: Username sudah terdaftar
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
app.post('/api/reservation/register', async (req, res) => {
    const { username, password, role } = req.body;
    try {
        const userExist = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
        if (userExist.rows.length > 0) {
            return res.status(400).json({ success: false, message: 'username udah ada mas' });
        }
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const newUser = await pool.query(
            'INSERT INTO users (username, password, role) VALUES ($1, $2, $3) RETURNING id, username, role',
            [username, hashedPassword, role || 'staff']
        );
        res.status(201).json({ success: true, message: 'user berhasil didaftarkan', data: newUser.rows[0] });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ success: false, message: 'gagal melakukan registrasi' });
    }
});

/**
 * @swagger
 * /api/reservation/login:
 *   post:
 *     summary: Login dan dapatkan JWT token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UserLogin'
 *     responses:
 *       200:
 *         description: Login berhasil
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: login sukses, nih token nya
 *                 token:
 *                   type: string
 *                   example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *       400:
 *         description: Username atau password salah
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
app.post('/api/reservation/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
        if (result.rows.length === 0) {
            return res.status(400).json({ success: false, message: 'username atau password salah' });
        }
        const user = result.rows[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'username atau password salah' });
        }
        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );
        res.json({ success: true, message: 'login sukses, nih token nya', token });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ success: false, message: 'terjadi kesalahan pada server' });
    }
});

/**
 * @swagger
 * /api/reservation/{id}:
 *   put:
 *     summary: Update data reservasi berdasarkan ID
 *     tags: [Reservation]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ReservationInput'
 *     responses:
 *       200:
 *         description: Data berhasil diubah
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Data berhasil diubah
 *                 data:
 *                   $ref: '#/components/schemas/Reservation'
 *       404:
 *         description: Data tidak ditemukan
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
app.put('/api/reservation/:id', verifyToken, async (req, res) => {
    try {
        const { nama_cust, tanggal, waktu, jumlah_orang, baby_chair_qty, no_hp } = req.body;
        const { id } = req.params;
        const result = await pool.query(
            'UPDATE reservation SET nama_cust=$1, tanggal=$2, waktu=$3, jumlah_orang=$4, baby_chair_qty=$5, no_hp=$6 WHERE id=$7 RETURNING *',
            [nama_cust, tanggal, waktu, jumlah_orang, baby_chair_qty, no_hp, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Data tidak ditemukan atau gagal diubah' });
        }
        res.status(200).json({ success: true, data: result.rows[0], message: 'Data berhasil diubah' });
    } catch (error) {
        console.error('gagal rubah data', error);
        res.status(500).json({ success: false, message: 'server bermasalah' });
    }
});

/**
 * @swagger
 * /api/reservation/{id}:
 *   delete:
 *     summary: Hapus reservasi berdasarkan ID
 *     tags: [Reservation]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Data berhasil dihapus
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Data berhasil dihapus
 *                 data:
 *                   $ref: '#/components/schemas/Reservation'
 *       404:
 *         description: Data tidak ditemukan
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
app.delete('/api/reservation/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM reservation WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Data tidak ditemukan atau sudah dihapus' });
        }
        res.status(200).json({ success: true, data: result.rows[0], message: 'Data berhasil dihapus' });
    } catch (error) {
        console.error('Error saat hapus data:', error);
        res.status(500).json({ success: false, message: 'Server bermasalah' });
    }
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
    console.log(`Server jalan di port ${PORT}`);
    console.log(`Swagger docs: http://localhost:${PORT}/api-docs`);
});
