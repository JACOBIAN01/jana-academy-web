import { motion, type Variants } from "framer-motion";

const pulse: Variants = {
  initial: {
    opacity: 0.5,
  },
  animate: {
    opacity: [0.5, 1, 0.5],
    transition: {
      duration: 1.6,
      repeat: Infinity,
      ease: "easeInOut",
    },
  },
};

export default function ProfileLoader() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-rose-50 via-white to-pink-50">
      {/* Cover */}
      <div className="h-36 bg-gradient-to-r from-rose-500 via-pink-400 to-amber-300" />

      <div className="max-w-5xl mx-auto px-5 -mt-16">
        <div className="rounded-3xl bg-white shadow-2xl p-8 border border-rose-100">

          {/* Profile */}
          <div className="flex flex-col md:flex-row md:items-end md:justify-between">

            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5">

              <motion.div
                variants={pulse}
                initial="initial"
                animate="animate"
                className="h-32 w-32 rounded-full bg-gradient-to-r from-rose-100 via-rose-200 to-pink-100"
              />

              <div className="space-y-4">

                <motion.div
                  variants={pulse}
                  initial="initial"
                  animate="animate"
                  className="h-8 w-56 rounded-xl bg-gray-200"
                />

                <motion.div
                  variants={pulse}
                  initial="initial"
                  animate="animate"
                  className="h-5 w-28 rounded-lg bg-rose-100"
                />
              </div>
            </div>

            <motion.div
              variants={pulse}
              initial="initial"
              animate="animate"
              className="mt-6 md:mt-0 h-11 w-36 rounded-xl bg-gray-200"
            />
          </div>

          {/* Cards */}

          <div className="grid md:grid-cols-2 gap-6 mt-10">

            {[1, 2].map((i) => (
              <div
                key={i}
                className="rounded-2xl border p-6 space-y-6 border-gray-100"
              >
                <motion.div
                  variants={pulse}
                  initial="initial"
                  animate="animate"
                  className="h-6 w-52 rounded-lg bg-gray-200"
                />

                {[1, 2, 3].map((j) => (
                  <div key={j}>
                    <motion.div
                      variants={pulse}
                      initial="initial"
                      animate="animate"
                      className="h-4 w-24 rounded bg-gray-200 mb-2"
                    />

                    <motion.div
                      variants={pulse}
                      initial="initial"
                      animate="animate"
                      className="h-6 w-full rounded bg-rose-100"
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Floating Glow */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.2, 0.4, 0.2],
        }}
        transition={{
          repeat: Infinity,
          duration: 5,
        }}
        className="fixed -top-40 -right-40 h-96 w-96 rounded-full bg-pink-300 blur-[120px]"
      />

      <motion.div
        animate={{
          scale: [1.2, 1, 1.2],
          opacity: [0.15, 0.3, 0.15],
        }}
        transition={{
          repeat: Infinity,
          duration: 6,
        }}
        className="fixed -bottom-40 -left-40 h-96 w-96 rounded-full bg-rose-300 blur-[120px]"
      />
    </div>
  );
}