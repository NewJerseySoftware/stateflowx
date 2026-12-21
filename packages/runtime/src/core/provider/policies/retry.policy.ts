/**
 * Runs one operation at a time until it succeeds or exhausts its attempts.
 * Synchronous throws and promise rejections follow the same retry path.
 *
 * @param attempts - Total calls including the first. Supply a positive integer;
 * only values below one are explicitly rejected before calling the operation.
 * @param delay - Fixed timer delay in milliseconds between attempts, not a
 * deadline for the operation itself.
 * @returns A promise resolving to the first success or rejecting with the last failure.
 */
export async function retry<T>(
    operation: () => Promise<T>,
    attempts: number,
    delay: number
): Promise<T> {

    if (attempts < 1) {
        throw new Error('Retry attempts must be greater than 0.');
    }

    let lastError: unknown;

    for (let attempt = 1; attempt <= attempts; attempt++) {

        try {

            return await operation();

        } catch (error) {

            lastError = error;

            if (attempt < attempts) {
                await new Promise(resolve =>
                    setTimeout(resolve, delay)
                );
            }
        }
    }

    throw lastError;
}
