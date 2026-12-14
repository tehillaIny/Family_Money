import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, CalendarDays, CheckCircle, Tag, Type, X,
  DollarSign, Tags, Repeat, CalendarCheck2, Hash
} from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { useData } from '@/hooks/useData.jsx';
import { useToast } from '@/components/ui/use-toast.js';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover.jsx';
import { Calendar } from '@/components/ui/calendar.jsx';
import {
  Select, SelectContent, SelectItem, SelectTrigger,
  SelectValue, SelectGroup
} from '@/components/ui/select.jsx';
import { format, subDays } from 'date-fns';
import { he } from 'date-fns/locale';
import TagSelector from '@/components/shared/TagSelector';

const NumpadButton = ({ value, onClick, className = '' }) => (
  <Button
    type="button"
    variant="outline"
    className={`text-xl h-[clamp(2.75rem,7dvh,3.25rem)] rounded-lg shadow-sm active:bg-primary/20 ${className}`}
    onClick={() => onClick(value)}
  >
    {value}
  </Button>
);

const AddTransactionMobilePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    categories,
    addTransaction,
    updateTransaction,
    editSingleTransaction,
    editEntireSeries,
    editFromCurrentOnward,
    getCategoryById,
    currentDate: contextCurrentDate,
    getIconComponent
  } = useData();
  const { toast } = useToast();

  const transactionToEdit = location.state?.transactionToEdit;
  const transactionToDuplicate = location.state?.transactionToDuplicate;
  const sourceData = transactionToEdit || transactionToDuplicate;

  const editMode = location.state?.editMode;
  const preselectedCategoryId = location.state?.preselectedCategoryId;
  const preselectedType = location.state?.type;
  const currentMonthDateFromNav = location.state?.currentMonthDate ? new Date(location.state.currentMonthDate) : new Date(contextCurrentDate);

  const initialStep = (sourceData || preselectedCategoryId) ? 2 : 1;
  const [step, setStep] = useState(initialStep);
  const [gridType, setGridType] = useState(preselectedType || 'expense');

  const [amountStr, setAmountStr] = useState(sourceData ? String(Math.abs(sourceData.amount)) : '0');
  const [description, setDescription] = useState(sourceData ? sourceData.description || '' : '');
  const [type, setType] = useState(sourceData ? sourceData.type : preselectedType || 'expense');
  const [selectedCategoryId, setSelectedCategoryId] = useState(sourceData ? sourceData.categoryId : preselectedCategoryId || '');
  const [tagsStr, setTagsStr] = useState(sourceData?.tags?.join(', ') || '');
  const [selectedDate, setSelectedDate] = useState(transactionToEdit ? new Date(transactionToEdit.date) : currentMonthDateFromNav);

  const [isRecurring, setIsRecurring] = useState(sourceData?.recurring || false);
  const [recurrenceFrequency, setRecurrenceFrequency] = useState(sourceData?.recurrenceFrequency || 'monthly');
  const [recurrenceDay, setRecurrenceDay] = useState(sourceData?.recurrenceDay || selectedDate.getDate());
  const [recurrenceEndType, setRecurrenceEndType] = useState(sourceData?.recurrenceEndType || 'count');
  const [recurrenceEndDate, setRecurrenceEndDate] = useState(sourceData?.recurrenceEndDate ? new Date(sourceData.recurrenceEndDate) : new Date());
  const [recurrenceOccurrences, setRecurrenceOccurrences] = useState(sourceData?.recurrenceOccurrences || 12);

  const [datePopoverOpen, setDatePopoverOpen] = useState(false);

  useEffect(() => {
    if (!sourceData && preselectedCategoryId) {
      setSelectedCategoryId(preselectedCategoryId);
      const cat = getCategoryById(preselectedCategoryId);
      if (cat?.type) setType(cat.type);
    }
  }, [preselectedCategoryId, sourceData, getCategoryById]);

  const handleNumpadInput = (value) => {
    if (value === '.' && amountStr.includes('.')) return;
    if (amountStr === '0' && value !== '.') {
      setAmountStr(value);
    } else {
      if (amountStr.length < 10) {
        setAmountStr(amountStr + value);
      }
    }
  };

  const handleBackClick = () => {
    if (step === 2 && initialStep === 1) {
      setStep(1);
    } else {
      navigate(-1);
    }
  };

  const handleCategoryGridSelect = (categoryId, categoryType) => {
    setSelectedCategoryId(categoryId);
    setType(categoryType || 'expense');
    setStep(2);
  };

  const handleSubmit = () => {
    const finalAmount = parseFloat(amountStr);
    if (isNaN(finalAmount) || finalAmount <= 0) {
      toast({ title: "שגיאה", description: "נא להזין סכום חוקי.", variant: "destructive" });
      return;
    }
    if (!selectedCategoryId) {
      toast({ title: "שגיאה", description: "נא לבחור קטגוריה.", variant: "destructive" });
      return;
    }

    const tagsArray = tagsStr.split(',').map(tag => tag.trim()).filter(Boolean);
    const formattedDate = format(selectedDate, 'yyyy-MM-dd');
    const formattedRecurrenceEndDate = recurrenceEndDate ? format(recurrenceEndDate, 'yyyy-MM-dd') : null;

    const transactionData = {
      id: transactionToEdit?.id, 
      type,
      amount: finalAmount,
      categoryId: selectedCategoryId,
      date: formattedDate,
      description,
      tags: tagsArray,
      recurring: isRecurring,
      recurrenceFrequency,
      recurrenceDay,
      recurrenceEndType,
      recurrenceEndDate: recurrenceEndType === 'date' ? formattedRecurrenceEndDate : null,
      recurrenceOccurrences: recurrenceEndType === 'count' ? recurrenceOccurrences : null,
    };

    if (transactionToEdit) {
      if (editMode) {
        switch (editMode) {
          case 'single': editSingleTransaction(transactionData); break;
          case 'future': editFromCurrentOnward(transactionToEdit, transactionData); break;
          case 'all': editEntireSeries(transactionToEdit.originalId || transactionToEdit.id, transactionData); break;
          default: updateTransaction(transactionData);
        }
      } else {
        updateTransaction(transactionData);
      }
      toast({ title: "הצלחה!", description: "העסקה עודכנה." });
    } else {
      addTransaction(transactionData);
      toast({ title: "הצלחה!", description: transactionToDuplicate ? "העסקה שוכפלה בהצלחה!" : "העסקה נוספה." });
    }

    navigate(-1);
  };

  const filteredCategories = categories.filter(cat => type === 'income' ? cat.type === 'income' : cat.type !== 'income' || !cat.type);
  const currentCategoryName = getCategoryById(selectedCategoryId)?.name_he || (type === 'income' ? 'בחר קטגורית הכנסה' : 'בחר קטגורית הוצאה');

  if (step === 1) {
    const gridCategories = categories.filter(cat => gridType === 'income' ? cat.type === 'income' : cat.type !== 'income' || !cat.type);
    
    return (
      <div className="flex h-full min-h-0 flex-col p-3 sm:p-6 bg-background" dir="rtl">
        <div className="flex shrink-0 items-center justify-between mb-4 pt-1">
          <div className="w-10"></div> 
          <h1 className="text-xl font-semibold">בחירת קטגוריה</h1>
          <Button variant="ghost" size="icon" onClick={handleBackClick}>
            <ArrowLeft className="h-6 w-6" />
          </Button>
        </div>

        <div className="flex justify-center mb-6">
          <div className="bg-muted p-1 rounded-xl flex w-full max-w-sm">
            <button
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${gridType === 'expense' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'}`}
              onClick={() => setGridType('expense')}
            >
              הוצאה
            </button>
            <button
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${gridType === 'income' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'}`}
              onClick={() => setGridType('income')}
            >
              הכנסה
            </button>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-3 gap-4 overflow-y-auto pb-6">
          {gridCategories.map(cat => {
            const Icon = getIconComponent(cat.iconName) || DollarSign;
            return (
              <div 
                key={cat.id} 
                className="flex flex-col items-center justify-center p-4 rounded-2xl bg-muted/40 active:bg-muted/80 cursor-pointer transition-all hover:scale-105"
                onClick={() => handleCategoryGridSelect(cat.id, cat.type)}
              >
                <div className={`p-3 rounded-full bg-background shadow-sm border border-border/50 mb-3`}>
                  <Icon className={`h-6 w-6 ${cat.color || 'text-primary'}`} />
                </div>
                <span className="text-xs text-center font-medium leading-tight text-foreground/80">{cat.name_he}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))]" dir="rtl">
      <div className="flex shrink-0 items-center justify-between mb-2">
        <div className="w-10"></div>
        <h1 className="text-xl font-semibold">
          {transactionToEdit ? 'עריכת עסקה' : (transactionToDuplicate ? 'שכפול עסקה' : 'הוספת עסקה חדשה')}
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={handleSubmit}>
            <CheckCircle className="h-6 w-6 text-primary" />
          </Button>
          <Button variant="ghost" size="icon" onClick={handleBackClick}>
            <ArrowLeft className="h-6 w-6" />
          </Button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 content-between gap-y-1.5 overflow-x-hidden overflow-y-auto pb-1">
        <div className="shrink-0 rounded-lg bg-muted p-2 text-center">
          <span className={`text-3xl font-bold ${type === 'expense' ? 'text-red-500' : 'text-green-500'}`}>
            {parseFloat(amountStr).toLocaleString('he-IL', {
              style: 'currency',
              currency: 'ILS',
              minimumFractionDigits: amountStr.includes('.') ? amountStr.split('.')[1].length : 0
            })}
          </span>
        </div>

        <div className="grid shrink-0 grid-cols-2 gap-2">
          <Popover open={datePopoverOpen} onOpenChange={setDatePopoverOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-11 w-full justify-start text-left font-normal" onClick={() => setDatePopoverOpen(true)}>
                <CalendarDays className="ml-2 h-5 w-5 opacity-70" />
                {selectedDate ? format(selectedDate, 'PPP', { locale: he }) : 'בחר תאריך'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={date => {
                  if (date && (!selectedDate || date.toISOString() !== selectedDate.toISOString())) {
                    setSelectedDate(date);
                  }
                }}
                initialFocus
                locale={he}
                dir="rtl"
              />
              <div className="p-2 border-t border-border grid grid-cols-4 gap-1">
                <Button variant="ghost" size="sm" onClick={() => setSelectedDate(new Date())}>היום</Button>
                <Button variant="ghost" size="sm" onClick={() => setSelectedDate(subDays(new Date(), 1))}>אתמול</Button>
                <Button variant="ghost" size="sm" onClick={() => setSelectedDate(currentMonthDateFromNav)}>חודש נוכחי</Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setDatePopoverOpen(false)}
                  disabled={!selectedDate}
                >
                  אישור
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          <Select value={type} onValueChange={(newType) => { setType(newType); setSelectedCategoryId(''); }}>
            <SelectTrigger className="h-11">
              <Type className="ml-2 h-5 w-5 opacity-70" />
              <SelectValue placeholder="סוג עסקה" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="expense">הוצאה</SelectItem>
              <SelectItem value="income">הכנסה</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId}>
          <SelectTrigger className="h-11 w-full">
            <Tag className="ml-2 h-5 w-5 opacity-70" />
            <SelectValue placeholder={currentCategoryName} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {filteredCategories.map((cat) => {
                const Icon = getIconComponent(cat.iconName) || DollarSign;
                return (
                  <SelectItem key={cat.id} value={cat.id}>
                    <div className="flex items-center">
                      <Icon className={`ml-2 h-4 w-4 ${cat.color || 'text-gray-400'}`} />
                      {cat.name_he}
                    </div>
                  </SelectItem>
                );
              })}
            </SelectGroup>
          </SelectContent>
        </Select>

        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="תיאור (אופציונלי)"
          className="h-11"
        />

        <div className="relative shrink-0">
          <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <div className="pl-10">
            <TagSelector
              value={tagsStr}
              onChange={setTagsStr}
              compact
            />
          </div>
        </div>

        <div className="shrink-0 space-y-2">
          <label className="flex min-h-8 items-center gap-2 text-sm">
            <input type="checkbox" checked={isRecurring} onChange={() => setIsRecurring(!isRecurring)} />
            <Repeat className="h-5 w-5" /> עסקה מתוזמנת
          </label>

          {isRecurring && (
            <>
              <Select value={recurrenceFrequency} onValueChange={setRecurrenceFrequency}>
                <SelectTrigger className="h-12 w-full">
                  <CalendarCheck2 className="ml-2 h-5 w-5 opacity-70" />
                  <SelectValue placeholder="תדירות" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">יומית</SelectItem>
                  <SelectItem value="weekly">שבועית</SelectItem>
                  <SelectItem value="monthly">חודשית</SelectItem>
                </SelectContent>
              </Select>

              <Input
                type="number"
                className="h-12"
                placeholder="יום בחודש"
                value={recurrenceDay}
                onChange={(e) => setRecurrenceDay(Number(e.target.value))}
              />

              <Select value={recurrenceEndType} onValueChange={setRecurrenceEndType}>
                <SelectTrigger className="h-12 w-full">
                  <SelectValue placeholder="מתי להפסיק" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="never">לא להפסיק</SelectItem>
                  <SelectItem value="date">בתאריך מסוים</SelectItem>
                  <SelectItem value="count">אחרי מספר פעמים</SelectItem>
                </SelectContent>
              </Select>

              {recurrenceEndType === 'date' && (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left h-12">
                      <CalendarDays className="ml-2 h-5 w-5 opacity-70" />
                      {format(recurrenceEndDate, 'PPP', { locale: he })}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={recurrenceEndDate}
                      onSelect={setRecurrenceEndDate}
                      initialFocus
                      locale={he}
                      dir="rtl"
                    />
                  </PopoverContent>
                </Popover>
              )}

              {recurrenceEndType === 'count' && (
                <Input
                  type="number"
                  className="h-12"
                  placeholder="מספר מופעים"
                  value={recurrenceOccurrences}
                  onChange={(e) => setRecurrenceOccurrences(Number(e.target.value))}
                  min={1}
                />
              )}
            </>
          )}
        </div>

        <div className="grid shrink-0 grid-cols-3 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
            <NumpadButton key={num} value={String(num)} onClick={handleNumpadInput} />
          ))}
          <NumpadButton value="." onClick={handleNumpadInput} />
          <NumpadButton value="0" onClick={handleNumpadInput} />
          <Button
            variant="outline"
            className="text-xl h-[clamp(2.75rem,7dvh,3.25rem)] rounded-lg shadow-sm active:bg-primary/20"
            onClick={() => setAmountStr(amountStr.length > 1 ? amountStr.slice(0, -1) : '0')}
          >
            <X />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AddTransactionMobilePage;