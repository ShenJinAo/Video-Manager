import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import groupsRouter from "./groups";
import camerasRouter from "./cameras";
import streamsRouter from "./streams";
import snapshotsRouter from "./snapshots";
import usersRouter from "./users";
import settingsRouter from "./settings";
import logsRouter from "./logs";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(groupsRouter);
router.use(camerasRouter);
router.use(streamsRouter);
router.use(snapshotsRouter);
router.use(usersRouter);
router.use(settingsRouter);
router.use(logsRouter);
router.use(statsRouter);

export default router;
