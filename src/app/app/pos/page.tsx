"use client";

import { motion } from 'framer-motion';
import { Suspense } from 'react';
import { POSRegister } from '../../../components/modules/pos/POSRegister';

export default function POSRegisterPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}
    >
      <Suspense fallback={null}><POSRegister /></Suspense>
    </motion.div>
  );
}

