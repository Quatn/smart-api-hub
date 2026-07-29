import { Router } from "express";
import { dynamicRead } from "../services/dynamicResourceAccess.js";

const router = Router();

router.get("/:resource", dynamicRead)

export default router;
