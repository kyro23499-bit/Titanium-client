import { Router, type IRouter } from "express";
import healthRouter from "./health";
import accountsRouter from "./accounts";
import instancesRouter from "./instances";
import modsRouter from "./mods";
import versionsRouter from "./versions";
import settingsRouter from "./settings";
import statsRouter from "./stats";
import newsRouter from "./news";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/accounts", accountsRouter);
router.use("/instances", instancesRouter);
router.use(modsRouter);
router.use("/versions", versionsRouter);
router.use("/settings", settingsRouter);
router.use("/stats", statsRouter);
router.use("/news", newsRouter);

export default router;
