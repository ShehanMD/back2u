import { Link } from "react-router";
import { motion } from "motion/react";

function Footer() {
    const currentYear = new Date().getFullYear();

    return (
        <motion.footer
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="mt-auto border-t border-slate-800 bg-slate-950 text-white"
        >
            <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8">

                <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">

                    {/* Project Name */}
                    <div className="text-center sm:text-left">
                        <Link
                            to="/"
                            className="text-2xl font-extrabold tracking-tight"
                        >
                            Back<span className="text-lime-400">2U</span>
                        </Link>

                        <p className="mt-1 text-sm text-slate-400">
                            Helping lost items find their way back home.
                        </p>
                    </div>

                    {/* Copyright and Developer Credit */}
                    <div className="text-center sm:text-right">
                        <p className="text-xs text-slate-400">
                            © {currentYear} Back2U. All rights reserved.
                        </p>

                        <p className="mt-2 text-sm text-slate-400">
                            Developed by{" "}
                            <span className="font-semibold text-lime-400">
                                Shehán Maduwantha
                            </span>
                        </p>
                    </div>

                </div>
            </div>
        </motion.footer>
    );
}

export default Footer;