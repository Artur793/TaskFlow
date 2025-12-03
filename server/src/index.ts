import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { db} from "./database/db";
import { sql } from "drizzle-orm"

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

app.get('/', (req, res) => {
    res.send('Task_flow API is running !! ');
})
// to test the connection to the db
app.get('/test-db', async (req, res) => {
    try{
        const result = await db.execute(sql`SELECT NOW()`); // to request the current date at the db-server
        res.json({ dbTime:result.rows[0].now});
    }catch(e){
        console.error('error while db-Query',e);
        res.status(500).send('db-Query Error');
    }
})
app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
})