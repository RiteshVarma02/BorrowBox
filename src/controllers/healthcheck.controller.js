import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// const healthCheck = (req, res, next) => {
//     try {
//         res.status(200).json(
//             new APIResponse(200, { message: "Server is running" }),
//         );
//     } catch (Err) {
//         next(Err);
//         console.log("Error in health check");
//     }
// };

const healthCheck = asyncHandler(async (req, res) => {
    res.status(200).json(
        new APIResponse(200, { message: "Server is running" }),
    );
});

export { healthCheck };
