import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import MonthNavigator from '@/components/shared/MonthNavigator.jsx';
import { Card, CardContent } from '@/components/ui/card.jsx';
import { Button } from '@/components/ui/button.jsx';
import { 
  PlusCircle, Edit3, Trash2, TrendingUp, TrendingDown, 
  DollarSign, Tag, Repeat, X, User, Copy
} from 'lucide-react';
import { motion, useAnimation } from 'framer-motion';
import { useData } from '@/hooks/useData.jsx';
import Header from '@/components/shared/Header.jsx';
import RecurringTransactionDialog from '@/components/shared/RecurringTransactionDialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { formatCurrency, formatDateHe } from '@/lib/utils.js';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

const monthNames = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
  'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
];

// --- רכיב החלקה מותאם אישית (הרקע האטום תוקן!) ---
const SwipeableTransactionItem = ({ transaction, children, onEdit, onDuplicate, onDelete }) => {
  const controls = useAnimation();

  const handleDragEnd = (event, info) => {
    const offset = info.offset.x;
    const velocity = info.velocity.x;

    // אם גררנו שמאלה (כדי למחוק)
    if (offset < -40 || velocity < -500) {
      controls.start({ x: -80 }); // נועל את הכרטיס במצב פתוח
    } 
    // אם גררנו ימינה (כדי לערוך/לשכפל)
    else if (offset > 40 || velocity > 500) {
      controls.start({ x: 160 }); // נועל במצב פתוח (160 זה רוחב של שני כפתורים)
    } 
    // אם לא גררנו מספיק חזק - מחזיר למרכז
    else {
      controls.start({ x: 0 });
    }
  };

  return (
    <div className="relative w-full overflow-hidden rounded-xl mb-3 shadow-sm border border-border/40 bg-secondary/20">
      
      {/* הרקע התחתון שמכיל את הכפתורים */}
      <div className="absolute inset-0 flex justify-between items-center z-0">
        
        {/* כפתורי ימין פיזי (מופיעים כשמושכים ימינה) -> עריכה ושכפול */}
        <div className="absolute left-0 top-0 bottom-0 flex h-full">
          <button 
            onClick={() => { controls.start({ x: 0 }); onDuplicate(transaction); }} 
            className="flex flex-col justify-center items-center w-20 bg-indigo-500 text-white hover:bg-indigo-600 transition-colors border-r border-indigo-400/30"
          >
            <Copy className="h-5 w-5 mb-1" />
            <span className="font-semibold text-[11px]">שכפל</span>
          </button>
          <button 
            onClick={() => { controls.start({ x: 0 }); onEdit(transaction); }} 
            className="flex flex-col justify-center items-center w-20 bg-blue-500 text-white hover:bg-blue-600 transition-colors"
          >
            <Edit3 className="h-5 w-5 mb-1" />
            <span className="font-semibold text-[11px]">ערוך</span>
          </button>
        </div>

        {/* כפתור שמאל פיזי (מופיע כשמושכים שמאלה) -> מחיקה */}
        <div className="absolute right-0 top-0 bottom-0 flex h-full">
          <button 
            onClick={() => { controls.start({ x: 0 }); onDelete(transaction); }} 
            className="flex flex-col justify-center items-center w-20 bg-red-500 text-white hover:bg-red-600 transition-colors"
          >
            <Trash2 className="h-5 w-5 mb-1" />
            <span className="font-semibold text-[11px]">מחק</span>
          </button>
        </div>
      </div>

      {/* הכרטיסיה עצמה שצפה מעל הכפתורים */}
      <motion.div
        drag="x"
        dragConstraints={{ left: -80, right: 160 }}
        dragElastic={0.1}
        dragDirectionLock
        onDragEnd={handleDragEnd}
        animate={controls}
        // הוספנו כאן את bg-card כדי לחסום את השקיפות!
        className="relative z-10 w-full touch-pan-y bg-card rounded-xl"
      >
        {children}
      </motion.div>
    </div>
  );
};


const TransactionsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { 
    getTransactionsForMonth, 
    getCategoryById, 
    deleteTransaction,
    deleteSingleTransaction,
    deleteEntireSeries,
    deleteFromCurrentOnward,
    currentDate, 
    searchTransactions,
    transactions: allTransactions
  } = useData();
  
  const [recurringDialogOpen, setRecurringDialogOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [dialogAction, setDialogAction] = useState('delete');
  const [selectedTag, setSelectedTag] = useState(null);
  const [search, setSearch] = useState('');
  const [searchPeriod, setSearchPeriod] = useState('current');
  const [rangeStartMonth, setRangeStartMonth] = useState(currentDate.getMonth());
  const [rangeStartYear, setRangeStartYear] = useState(currentDate.getFullYear());
  
  const filterCategoryId = location.state?.filterCategoryId;
  const yearsInData = allTransactions
    .map(transaction => Number(transaction.date.slice(0, 4)))
    .filter(Number.isInteger);
  const firstAvailableYear = yearsInData.reduce(
    (earliest, year) => Math.min(earliest, year),
    currentDate.getFullYear() - 5
  );
  const years = Array.from(
    { length: currentDate.getFullYear() - firstAvailableYear + 1 },
    (_, index) => currentDate.getFullYear() - index
  );

  useEffect(() => {
    const startMonthIndex = rangeStartYear * 12 + rangeStartMonth;
    const endMonthIndex = currentDate.getFullYear() * 12 + currentDate.getMonth();
    if (startMonthIndex > endMonthIndex) {
      setRangeStartMonth(currentDate.getMonth());
      setRangeStartYear(currentDate.getFullYear());
    }
  }, [currentDate, rangeStartMonth, rangeStartYear]);

  let transactions = getTransactionsForMonth();

  if (search || searchPeriod !== 'current') {
    const searchResults = searchTransactions(search);
    if (searchPeriod === 'all') {
      transactions = searchResults;
    } else if (searchPeriod === 'range') {
      const startMonthIndex = rangeStartYear * 12 + rangeStartMonth;
      const endMonthIndex = currentDate.getFullYear() * 12 + currentDate.getMonth();
      transactions = searchResults.filter(transaction => {
        const [year, month] = transaction.date.split('-').map(Number);
        const transactionMonthIndex = year * 12 + month - 1;
        return transactionMonthIndex >= startMonthIndex && transactionMonthIndex <= endMonthIndex;
      });
    } else {
      transactions = searchResults.filter(transaction => {
        const [year, month] = transaction.date.split('-').map(Number);
        return year === currentDate.getFullYear() && month === currentDate.getMonth() + 1;
      });
    }
  }

  if (filterCategoryId) {
    transactions = transactions.filter(t => t.categoryId === filterCategoryId);
  }

  if (selectedTag) {
    transactions = transactions.filter(t => t.tags?.includes(selectedTag));
  }

  const transactionTotals = transactions.reduce((totals, transaction) => {
    const amount = parseFloat(transaction.amount || 0);
    if (transaction.type === 'income') totals.income += amount;
    if (transaction.type === 'expense') totals.expenses += amount;
    return totals;
  }, { income: 0, expenses: 0 });
  const balance = transactionTotals.income - transactionTotals.expenses;

  const emptyTransactionsMessage = search
    ? 'לא נמצאו עסקאות התואמות לחיפוש בתקופה שנבחרה.'
    : filterCategoryId
      ? 'אין עסקאות לקטגוריה זו בתקופה שנבחרה.'
      : searchPeriod === 'all'
        ? 'אין עסקאות להצגה בתקופה שנבחרה.'
        : searchPeriod === 'range'
          ? 'אין עסקאות בטווח שנבחר.'
          : 'אין עסקאות לחודש זה.';
  
  const handleEdit = (transaction) => {
    if (transaction.originalId || transaction.recurring) {
      setSelectedTransaction(transaction);
      setDialogAction('edit');
      setRecurringDialogOpen(true);
    } else {
      navigate('/add-transaction', { state: { transactionToEdit: transaction } });
    }
  };

  const handleDelete = (transaction) => {
    if (transaction.originalId || transaction.recurring) {
      setSelectedTransaction(transaction);
      setDialogAction('delete');
      setRecurringDialogOpen(true);
    } else {
      deleteTransaction(transaction.id);
    }
  };

  const handleDuplicate = (transaction) => {
    const { id, date, originalId, recurring, recurrenceFrequency, recurrenceEndType, recurrenceEndDate, ...transactionCopy } = transaction;
    navigate('/add-transaction', { state: { transactionToDuplicate: transactionCopy } });
  };

  const handleRecurringAction = (action) => {
    if (!selectedTransaction) return;

    if (dialogAction === 'delete') {
      switch (action) {
        case 'single':
          deleteSingleTransaction(selectedTransaction.id);
          break;
        case 'future':
          deleteFromCurrentOnward(selectedTransaction);
          break;
        case 'all':
          deleteEntireSeries(selectedTransaction.originalId || selectedTransaction.id);
          break;
      }
    } else if (dialogAction === 'edit') {
      navigate('/add-transaction', { 
        state: { 
          transactionToEdit: selectedTransaction,
          editMode: action
        } 
      });
    }
  };
  
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const isFutureTransaction = (date) => {
    const transactionDate = new Date(date);
    transactionDate.setHours(0, 0, 0, 0);
    return transactionDate > now;
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
  };

  const itemVariants = {
    hidden: { x: 20, opacity: 0 },
    visible: { x: 0, opacity: 1 },
  };

  return (
    <>
      <Header />
      <div className="space-y-6 pb-16 px-2 sm:px-0">
        <MonthNavigator />
        
        {/* חיפוש וכפתור הוספה */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-2">
          <div className="flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Input
                  type="text"
                  placeholder="חיפוש כללי (קטגוריה, תיאור, יוצר...)"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-8"
                />
                {search && (
                  <button onClick={() => setSearch('')} className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary">
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1" role="group" aria-label="תקופת חיפוש">
                {[
                  { value: 'current', label: 'החודש המוצג' },
                  { value: 'all', label: 'כל התקופות' },
                  { value: 'range', label: 'טווח תאריכים' },
                ].map(option => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={searchPeriod === option.value}
                    onClick={() => {
                      if (option.value === 'range') {
                        setRangeStartMonth(currentDate.getMonth());
                        setRangeStartYear(currentDate.getFullYear());
                      }
                      setSearchPeriod(option.value);
                    }}
                    className={`min-h-10 rounded-lg px-2 text-xs font-medium transition-colors sm:text-sm ${
                      searchPeriod === option.value
                        ? 'bg-background text-primary shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            {searchPeriod === 'range' && (
              <>
                <div className="grid grid-cols-2 gap-2 sm:max-w-sm">
                  <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                    חודש התחלה
                    <select
                      value={rangeStartMonth}
                      onChange={event => setRangeStartMonth(Number(event.target.value))}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      {monthNames.slice(0, rangeStartYear === currentDate.getFullYear() ? currentDate.getMonth() + 1 : 12).map((month, index) => (
                        <option key={month} value={index}>{month}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                    שנת התחלה
                    <select
                      value={rangeStartYear}
                      onChange={event => setRangeStartYear(Number(event.target.value))}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      {years.map(year => <option key={year} value={year}>{year}</option>)}
                    </select>
                  </label>
                </div>
                <div className="rounded-lg border border-primary/15 bg-primary/5 px-3 py-2 text-sm">
                  <span className="block text-xs text-muted-foreground">טווח החיפוש</span>
                  <span className="font-medium text-primary" dir="rtl">
                    {format(new Date(rangeStartYear, rangeStartMonth, 1), 'LLLL yyyy', { locale: he })}
                    {' ← '}
                    {format(currentDate, 'LLLL yyyy', { locale: he })}
                  </span>
                </div>
              </>
            )}
          </div>
          <div className="flex justify-end mt-2 sm:mt-0">
            <Button onClick={() => navigate('/add-transaction', {state: {currentMonthDate: currentDate.toISOString()}})} className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-md">
              <PlusCircle className="ml-2 h-5 w-5" /> הוסף עסקה
            </Button>
          </div>
        </div>

        {/* סינון תגיות */}
        {selectedTag && (
          <div className="mb-4 flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
            <span className="text-sm text-muted-foreground">מסנן לפי תגית:</span>
            <span className="px-2 py-1 text-xs bg-primary/20 text-primary rounded-full flex items-center gap-1">
              {selectedTag}
              <button
                onClick={() => setSelectedTag(null)}
                className="hover:text-primary/80"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          </div>
        )}

        <Card className="clean-card">
          <CardContent className="grid grid-cols-3 gap-2 p-3 text-center">
            <div>
              <p className="text-xs text-muted-foreground">סה״כ הכנסות</p>
              <p className="font-bold text-green-600 dark:text-green-400" dir="ltr">
                {formatCurrency(transactionTotals.income)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">סה״כ הוצאות</p>
              <p className="font-bold text-red-600 dark:text-red-400" dir="ltr">
                {formatCurrency(transactionTotals.expenses)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">מאזן</p>
              <p className={`font-bold ${balance >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-orange-600 dark:text-orange-400'}`} dir="ltr">
                {formatCurrency(balance)}
              </p>
            </div>
          </CardContent>
        </Card>

        {transactions.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="clean-card border-dashed bg-transparent">
              <CardContent className="pt-10 pb-10 flex flex-col items-center justify-center text-center">
                <div className="bg-muted p-4 rounded-full mb-4">
                    <DollarSign className="h-8 w-8 text-muted-foreground/50" />
                </div>
                <p className="text-muted-foreground text-lg font-medium">
                  {emptyTransactionsMessage}
                </p>
                {!filterCategoryId && !search && searchPeriod === 'current' && (
                  <p className="text-sm text-muted-foreground mt-2">לחץ על "הוסף עסקה" כדי להתחיל!</p>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <motion.ul variants={containerVariants} initial="hidden" animate="visible" className="space-y-3">
            {transactions.map((transaction, index) => {
              const categoryInfo = getCategoryById(transaction.categoryId);
              const IconComponent = transaction.type === 'income' 
                ? TrendingUp 
                : transaction.type === 'expense' 
                  ? TrendingDown 
                  : DollarSign;
              const categoryName = categoryInfo ? categoryInfo.name_he : 'לא מסווג';
              const categoryColor = categoryInfo ? categoryInfo.color : 'text-gray-500';
              const isFuture = isFutureTransaction(transaction.date);

              const amountColor = transaction.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
              const iconBgColor = transaction.type === 'income' ? 'bg-green-500/10' : `${categoryColor?.replace('text-', 'bg-')}/10`;
              const iconColorClass = transaction.type === 'income' ? 'text-green-600 dark:text-green-400' : categoryColor || 'text-gray-500';

              const showSeparator = index > 0 && isFuture && !isFutureTransaction(transactions[index - 1].date);

              return (
                <React.Fragment key={transaction.id}>
                  {showSeparator && (
                    <div className="relative my-6" data-swipeable="false">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-dashed border-gray-300 dark:border-gray-700"></div>
                      </div>
                      <div className="relative flex justify-center">
                        <span className="bg-background px-3 text-xs font-medium text-muted-foreground">עסקאות עתידיות</span>
                      </div>
                    </div>
                  )}
                  
                  <motion.div variants={itemVariants}>
                    <SwipeableTransactionItem 
                      transaction={transaction}
                      onEdit={handleEdit}
                      onDuplicate={handleDuplicate}
                      onDelete={handleDelete}
                    >
                      <Card className={`w-full clean-card border-none m-0 rounded-xl hover:shadow-md transition-all duration-200 bg-transparent ${isFuture ? 'opacity-60' : ''}`}>
                        <CardContent className="p-3 sm:p-4 flex items-center justify-between">
                          
                          <div className="flex items-center space-x-3 rtl:space-x-reverse min-w-0 flex-1">
                            <div className={`p-3 rounded-2xl ${iconBgColor} shrink-0`}>
                              <IconComponent className={`h-5 w-5 ${iconColorClass}`} />
                            </div>
                            
                            <div className="flex-1 min-w-0 pr-2">
                              <div className="flex items-center gap-2 mb-0.5">
                                <p className="font-semibold text-base text-foreground truncate">
                                  {categoryName}
                                </p>
                                {(transaction.originalId || transaction.recurring) && (
                                  <Repeat className="h-3.5 w-3.5 text-muted-foreground/70" />
                                )}
                              </div>

                              <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
                                <span>{formatDateHe(transaction.date)}</span>
                                {transaction.description && (
                                  <>
                                    <span className="text-muted-foreground/40">•</span>
                                    <span className="truncate max-w-[150px]">{transaction.description}</span>
                                  </>
                                )}

                                {transaction.creatorName && (
                                  <div className="flex items-center gap-1 bg-secondary/50 px-1.5 py-0.5 rounded text-[10px] text-secondary-foreground font-medium select-none">
                                      <User className="h-3 w-3" />
                                      {transaction.creatorName}
                                  </div>
                                )}
                              </div>

                              {/* תגיות */}
                              {transaction.tags && transaction.tags.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1">
                                  {transaction.tags.map(tag => (
                                    <button
                                      key={tag}
                                      onClick={(e) => { e.stopPropagation(); setSelectedTag(tag); }}
                                      className="px-2 py-0.5 text-[10px] bg-muted hover:bg-primary/10 hover:text-primary text-muted-foreground rounded-md flex items-center transition-colors border border-transparent hover:border-primary/20"
                                    >
                                      <Tag className="h-2.5 w-2.5 mr-1 rtl:ml-1 rtl:mr-0" />
                                      {tag}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 rtl:mr-2">
                            <p className={`text-lg font-bold whitespace-nowrap ${amountColor}`} dir="ltr">
                              {formatCurrency(transaction.amount)}
                            </p>

                            {/* כפתורים רגילים (מופיעים רק במחשב או במסכים רחבים, בסלולר מחליקים) */}
                            <div className="hidden sm:flex flex-col gap-1 sm:flex-row sm:gap-0">
                              <Button variant="ghost" size="icon" onClick={() => handleDuplicate(transaction)} title="שכפל" className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-full">
                                <Copy className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleEdit(transaction)} title="ערוך" className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-full">
                                <Edit3 className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleDelete(transaction)} title="מחק" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>

                        </CardContent>
                      </Card>
                    </SwipeableTransactionItem>
                  </motion.div>
                </React.Fragment>
              );
            })}
          </motion.ul>
        )}
      </div>

      <RecurringTransactionDialog
        isOpen={recurringDialogOpen}
        onClose={() => setRecurringDialogOpen(false)}
        onAction={handleRecurringAction}
        actionType={dialogAction}
      />
    </>
  );
};

export default TransactionsPage;