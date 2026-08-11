"use client";

import { motion } from 'framer-motion';
import { Suspense } from 'react';
import { CustomerLedger } from '../../../components/modules/customers/CustomerLedger';

export default function CustomerLedgerPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}
    >
      <Suspense fallback={null}><CustomerLedger /></Suspense>
    </motion.div>
  );
}

