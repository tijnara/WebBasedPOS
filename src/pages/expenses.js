import React from 'react';
import ExpensesPage from '../components/pages/ExpensesPage';
import { useStore } from '../store/useStore';

export default function ExpensesRoutePage(props) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    return <ExpensesPage {...props} isDemo={isDemo} />;
}