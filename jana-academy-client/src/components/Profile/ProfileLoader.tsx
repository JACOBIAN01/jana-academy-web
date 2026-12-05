import { motion, type Variants } from "framer-motion";
import Paar from "../UI/Paar";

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
    <div className="min-h-screen bg-white">
      {/* Cover: the same red border as the profile header */}
      <div className="h-24 bg-laal-600 md:h-32" />
      <Paar />

      <div className="max-w-5xl mx-auto px-5 -mt-16">
        <div className="rounded-md bg-white p-8 border border-stone-200">
          {/* Profile */}
          <div className="flex flex-col md:flex-row md:items-end md:justify-between">
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5">
              <motion.div
                variants={pulse}
                initial="initial"
                animate="animate"
                className="h-32 w-32 rounded-full border-4 border-white bg-stone-200"
              />

              <div className="space-y-4">
                <motion.div
                  variants={pulse}
                  initial="initial"
                  animate="animate"
                  className="h-8 w-56 rounded-sm bg-stone-200"
                />

                <motion.div
                  variants={pulse}
                  initial="initial"
                  animate="animate"
                  className="h-5 w-28 rounded-sm bg-stone-100"
                />
              </div>
            </div>

            <motion.div
              variants={pulse}
              initial="initial"
              animate="animate"
              className="mt-6 md:mt-0 h-11 w-36 rounded-sm bg-stone-200"
            />
          </div>

          {/* Cards */}

          <div className="grid md:grid-cols-2 gap-6 mt-10">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="rounded-md border p-6 space-y-6 border-stone-200"
              >
                <motion.div
                  variants={pulse}
                  initial="initial"
                  animate="animate"
                  className="h-6 w-52 rounded-sm bg-stone-200"
                />

                {[1, 2, 3].map((j) => (
                  <div key={j}>
                    <motion.div
                      variants={pulse}
                      initial="initial"
                      animate="animate"
                      className="h-4 w-24 rounded bg-stone-200 mb-2"
                    />

                    <motion.div
                      variants={pulse}
                      initial="initial"
                      animate="animate"
                      className="h-6 w-full rounded bg-stone-100"
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
