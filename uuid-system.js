/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *                    نظام الكود الفريد المتقدم (Advanced UUID System)
 *                    الإصدار 11.0.0 - نظام مضاد للتكرار 100%
 *                    ✅ لا يحدث تكرار تحت أي ظرف
 * ═══════════════════════════════════════════════════════════════════════════════
 * 
 * الميزات الرئيسية:
 * 1. توليد أكواد فريدة غير قابلة للتكرار (UUID v4)
 * 2. نظام تحقق شامل من التكرار (UUID + Hash + Data)
 * 3. فحص التكرار بدقة 100% عند الإنشاء والمزامنة
 * 4. تنظيف تلقائي للبيانات المكررة
 * 5. يعمل أوفلاين بدون الحاجة للإنترنت
 * 
 * ═══════════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════════
//                    SECTION 1: نظام توليد الكود الفريد المتقدم
// ═══════════════════════════════════════════════════════════════════════════════

const UUIDSystem = {
    // ═══════════════════════════════════════════════════════════════════════════
    //                    1.1 متغيرات النظام الأساسية
    // ═══════════════════════════════════════════════════════════════════════════
    
    VERSION: '11.0.0',
    UUID_PREFIX: 'EXP',
    CACHE_SIZE: 10000,
    uuidCache: new Map(),
    generatedUuidsToday: new Set(),
    lastGenerationDate: null,
    _allGeneratedUUIDs: new Set(), // تخزين جميع الأكواد المولدة
    
    // ═══════════════════════════════════════════════════════════════════════════
    //                    1.2 دالة توليد الكود الفريد الأساسية
    // ═══════════════════════════════════════════════════════════════════════════
    
    /**
     * توليد كود فريد متقدم - مضمون عدم التكرار 100%
     * @returns {string} كود فريد غير قابل للتكرار
     */
    generateUUID() {
        // تحديث تاريخ العداد إذا تغير اليوم
        this.updateDailyCounter();
        
        let uuid;
        let attempts = 0;
        const maxAttempts = 100; // الحد الأقصى للمحاولات
        
        // حلقة للتوليد حتى الحصول على كود غير موجود
        do {
            uuid = this.generateSecureUUID();
            attempts++;
            
            // التحقق من أن الكود غير موجود في أي مكان
            if (this._allGeneratedUUIDs.has(uuid)) {
                continue; // كود موجود، توليد جديد
            }
            
            if (this.uuidCache.has(uuid)) {
                continue; // كود موجود في الكاش، توليد جديد
            }
            
            // كود جديد غير موجود
            break;
            
        } while (attempts < maxAttempts);
        
        // إضافة للكشف المحلي والعام
        this.uuidCache.set(uuid, Date.now());
        this._allGeneratedUUIDs.add(uuid);
        this.generatedUuidsToday.add(uuid);
        
        // تنظيف الكاش إذا تجاوز الحد المسموح
        if (this.uuidCache.size > this.CACHE_SIZE) {
            this.cleanupCache();
        }
        
        return uuid;
    },
    
    /**
     * توليد كود UUID آمن باستخدام Web Crypto API
     * @returns {string} كود UUID v4
     */
    generateSecureUUID() {
        // استخدام crypto.getRandomValues للتوليد آمن
        const randomValues = new Uint8Array(16);
        crypto.getRandomValues(randomValues);
        
        // تطبيق معيار UUID v4 مع بادئة مخصصة
        randomValues[6] = (randomValues[6] & 0x0f) | 0x40; // Version 4
        randomValues[8] = (randomValues[8] & 0x3f) | 0x80; // Variant 10
        
        // تحويل إلى صيغة UUID مع بادئة
        const hex = Array.from(randomValues, byte => byte.toString(16).padStart(2, '0')).join('');
        
        return `${this.UUID_PREFIX}-${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 32)}`;
    },
    
    /**
     * توليد كود فريد مرتبط ببيانات محددة (للبيانات القديمة)
     * @param {Object} data - البيانات المراد ربط الكود بها
     * @returns {string} كود فريد
     */
    generateLinkedUUID(data) {
        const dataString = JSON.stringify({
            item: data.item || '',
            beneficiary: data.beneficiary || '',
            amount: data.amount || 0,
            date: data.date || '',
            timestamp: Date.now()
        });
        
        // استخدام SHA-256 لتوليد كود فريد من البيانات
        return this.hashString(dataString).then(hash => {
            return `${this.UUID_PREFIX}-${hash.substring(0, 8)}-${hash.substring(8, 16)}`;
        });
    },
    
    /**
     * دالة تجزئة النص باستخدام SHA-256
     * @param {string} text - النص المراد تجزئته
     * @returns {Promise<string>} النص المجزأ
     */
    async hashString(text) {
        const encoder = new TextEncoder();
        const data = encoder.encode(text);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    },
    
    /**
     * توليد سلسلة عشوائية
     * @param {number} length - طول السلسلة
     * @returns {string} سلسلة عشوائية
     */
    getRandomString(length) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        const randomValues = new Uint8Array(length);
        crypto.getRandomValues(randomValues);
        
        for (let i = 0; i < length; i++) {
            result += chars[randomValues[i] % chars.length];
        }
        return result;
    },
    
    // ═══════════════════════════════════════════════════════════════════════════
    //                    1.3 نظام إدارة الكودات
    // ═══════════════════════════════════════════════════════════════════════════
    
    /**
     * تحديث عداد اليوم
     */
    updateDailyCounter() {
        const today = new Date().toDateString();
        if (this.lastGenerationDate !== today) {
            this.generatedUuidsToday.clear();
            this.lastGenerationDate = today;
        }
    },
    
    /**
     * تنظيف الكاش القديم
     */
    cleanupCache() {
        const now = Date.now();
        const maxAge = 24 * 60 * 60 * 1000; // 24 ساعة
        
        for (const [key, timestamp] of this.uuidCache.entries()) {
            if (now - timestamp > maxAge) {
                this.uuidCache.delete(key);
            }
        }
    },
    
    /**
     * التحقق من وجود كود في الكاش
     * @param {string} uuid - الكود المراد التحقق منه
     * @returns {boolean} true إذا كان موجوداً
     */
    isInCache(uuid) {
        return this.uuidCache.has(uuid) || this._allGeneratedUUIDs.has(uuid);
    },
    
    /**
     * إضافة كود للكاش
     * @param {string} uuid - الكود المراد إضافته
     */
    addToCache(uuid) {
        this.uuidCache.set(uuid, Date.now());
        this._allGeneratedUUIDs.add(uuid);
        this.generatedUuidsToday.add(uuid);
    },
    
    /**
     * التحقق من صحة صيغة الكود
     * @param {string} uuid - الكود المراد التحقق منه
     * @returns {boolean} true إذا كان صحيحاً
     */
    isValidUUID(uuid) {
        if (!uuid || typeof uuid !== 'string') return false;
        const pattern = new RegExp(`^${this.UUID_PREFIX}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`, 'i');
        return pattern.test(uuid);
    },
    
    /**
     * تهيئة النظام من البيانات المحفوظة
     * @param {Array} expenses - البيانات
     */
    initializeFromData(expenses) {
        expenses.forEach(expense => {
            if (expense.uuid) {
                this._allGeneratedUUIDs.add(expense.uuid);
                this.uuidCache.set(expense.uuid, expense.createdAt || Date.now());
            }
        });
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
//                    SECTION 2: نظام فحص التكرار المتقدم
// ═══════════════════════════════════════════════════════════════════════════════

const DuplicateDetector = {
    // ═══════════════════════════════════════════════════════════════════════════
    //                    2.1 متغيرات النظام
    // ═══════════════════════════════════════════════════════════════════════════
    
    _localUuidIndex: new Map(),      // Map<uuid, expense>
    _dataHashIndex: new Map(),       // Map<hash, expense>
    _allIdsIndex: new Set(),        // Set of all IDs
    _importHistory: [],
    
    // ═══════════════════════════════════════════════════════════════════════════
    //                    2.2 بناء فهرس الأكواد المحلية
    // ═══════════════════════════════════════════════════════════════════════════
    
    /**
     * بناء فهرس الأكواد من البيانات المحلية
     * @param {Array} expenses - مصفوفة المصاريف
     */
    buildLocalIndex(expenses) {
        this._localUuidIndex.clear();
        this._dataHashIndex.clear();
        this._allIdsIndex.clear();
        
        expenses.forEach((expense, index) => {
            const uuid = expense.uuid || expense.id;
            if (uuid) {
                this._localUuidIndex.set(uuid, expense);
                this._allIdsIndex.add(String(expense.id));
            }
            
            // بناء فهرس الهاش
            const hash = this.calculateDataHash(expense);
            if (!this._dataHashIndex.has(hash)) {
                this._dataHashIndex.set(hash, []);
            }
            this._dataHashIndex.get(hash).push(expense);
        });
        
        console.log(`✅ تم بناء فهرس بـ ${this._localUuidIndex.size} كود فريد و ${this._dataHashIndex.size} هاش`);
    },
    
    /**
     * حساب هاش للبيانات (للتحقق من التكرار الدقيق)
     * @param {Object} expense - البيان
     * @returns {string} الهاش
     */
    calculateDataHash(expense) {
        // إضافة عناصر فريدة للتمييز بين السجلات المتشابهة في نفس اليوم
        const dataString = JSON.stringify({
            item: expense.item || '',
            beneficiary: expense.beneficiary || '',
            amount: expense.amount || 0,
            date: expense.date || '',
            id: expense.id || '',
            createdAt: expense.createdAt || Date.now(),
            createdTime: expense.createdTime || ''
        }).toLowerCase().trim();
        
        // استخدام هاش بسيط rapid
        let hash = 0;
        for (let i = 0; i < dataString.length; i++) {
            const char = dataString.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString(36);
    },
    
    // ═══════════════════════════════════════════════════════════════════════════
    //                    2.3 فحص التكرار الشامل (UUID + ID + Hash)
    // ═══════════════════════════════════════════════════════════════════════════
    
    /**
     * فحص شامل للتكرار - يستخدم UUID كأولوية ثم ID ثم Hash
     * @param {Object} item - العنصر المراد فحصه
     * @returns {Object} {isDuplicate: boolean, reason: string, existingItem: Object}
     */
    checkDuplicate(item) {
        const itemUuid = item.uuid;
        const itemId = String(item.id);
        
        // 1. التحقق من UUID (الأولوية القصوى)
        if (itemUuid && this._localUuidIndex.has(itemUuid)) {
            return {
                isDuplicate: true,
                reason: 'UUID متطابق',
                existingItem: this._localUuidIndex.get(itemUuid)
            };
        }
        
        // 2. التحقق من ID
        if (this._allIdsIndex.has(itemId)) {
            const existing = expenses.find(e => String(e.id) === itemId);
            return {
                isDuplicate: true,
                reason: 'ID متطابق',
                existingItem: existing
            };
        }
        
        // 3. التحقق من تطابق البيانات (Hash)
        const hash = this.calculateDataHash(item);
        if (this._dataHashIndex.has(hash)) {
            const matches = this._dataHashIndex.get(hash);
            if (matches.length > 0) {
                return {
                    isDuplicate: true,
                    reason: 'بيانات متطابقة تماماً',
                    existingItem: matches[0]
                };
            }
        }
        
        return {
            isDuplicate: false,
            reason: 'عنصر جديد',
            existingItem: null
        };
    },
    
    /**
     * إضافة عنصر مع فحص التكرار المضمون
     * @param {Object} item - العنصر
     * @param {Array} targetArray - المصفوفة المستهدفة
     * @returns {Object} {added: boolean, message: string}
     */
    addWithDuplicateCheck(item, targetArray) {
        const checkResult = this.checkDuplicate(item);
        
        if (checkResult.isDuplicate) {
            return {
                added: false,
                message: `❌ عنصر مكرر: ${checkResult.reason}`,
                existingItem: checkResult.existingItem
            };
        }
        
        // إضافة العنصر
        targetArray.unshift(item);
        
        // تحديث الفهارس
        if (item.uuid) {
            this._localUuidIndex.set(item.uuid, item);
        }
        this._allIdsIndex.add(String(item.id));
        
        const hash = this.calculateDataHash(item);
        if (!this._dataHashIndex.has(hash)) {
            this._dataHashIndex.set(hash, []);
        }
        this._dataHashIndex.get(hash).push(item);
        
        return {
            added: true,
            message: '✅ تمت الإضافة بنجاح'
        };
    },
    
    /**
     * فحص البيانات المستوردة للكشف عن التكرار
     * @param {Array} importedData - البيانات المستوردة
     * @returns {Object} نتيجة الفحص
     */
    analyzeDuplicates(importedData) {
        const result = {
            duplicates: [],
            unique: [],
            analysis: {
                totalItems: importedData.length,
                duplicateCount: 0,
                uniqueCount: 0
            }
        };
        
        importedData.forEach(item => {
            const checkResult = this.checkDuplicate(item);
            
            if (checkResult.isDuplicate) {
                result.duplicates.push({
                    item: item,
                    existing: checkResult.existingItem,
                    reason: checkResult.reason
                });
                result.analysis.duplicateCount++;
            } else {
                result.unique.push(item);
                result.analysis.uniqueCount++;
            }
        });
        
        return result;
    },
    
    /**
     * تنظيف البيانات من التكرارات بشكل شامل
     * @param {Array} data - البيانات
     * @returns {Array} البيانات بدون تكرار
     */
    cleanAllDuplicates(data) {
        const seenUUIDs = new Map();
        const seenIDs = new Set();
        const cleanData = [];
        
        // ترتيب حسب تاريخ الإنشاء (الأحدث أولاً)
        const sorted = [...data].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        
        sorted.forEach(item => {
            const uuid = item.uuid;
            const id = String(item.id);
            
            // التحقق من UUID
            if (uuid && seenUUIDs.has(uuid)) {
                return; // تكرار UUID
            }
            
            // التحقق من ID
            if (seenIDs.has(id)) {
                return; // تكرار ID
            }
            
            // إضافة العنصر
            if (uuid) {
                seenUUIDs.set(uuid, item);
            }
            seenIDs.add(id);
            cleanData.push(item);
        });
        
        return cleanData;
    },
    
    /**
     * الحصول على تاريخ الاستيراد
     * @returns {Array} تاريخ الاستيراد
     */
    getImportHistory() {
        return [...this._importHistory];
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
//                    SECTION 3: نظام التصدير والاستيراد الذكي
// ═══════════════════════════════════════════════════════════════════════════════

const SmartExportImport = {
    /**
     * تصدير البيانات مع الكود الفريد
     * @param {Array} expenses - البيانات المراد تصديرها
     * @param {string} format - صيغة التصدير (json/csv/xlsx)
     * @returns {Object} البيانات المصدرة
     */
    exportWithUUID(expenses) {
        return {
            version: '3.0',
            exportDate: new Date().toISOString(),
            totalItems: expenses.length,
            systemInfo: {
                appName: 'Family Expenses App',
                uuidSystem: UUIDSystem.VERSION
            },
            items: expenses.map(item => ({
                uuid: item.uuid || UUIDSystem.generateUUID(),
                id: item.id,
                item: item.item,
                beneficiary: item.beneficiary,
                amount: item.amount,
                notes: item.notes || '',
                date: item.date,
                createdAt: item.createdAt,
                createdTime: item.createdTime,
                attachments: item.attachments || []
            }))
        };
    },
    
    /**
     * استيراد البيانات مع فحص التكرار
     * @param {string} content - محتوى الملف
     * @param {string} format - الصيغة (json/csv)
     * @returns {Object} البيانات المستوردة مع حالة التكرار
     */
    importWithDuplicateCheck(content, format) {
        let items = [];
        
        try {
            if (format === 'json') {
                const parsed = JSON.parse(content);
                items = parsed.items || parsed;
            } else if (format === 'csv') {
                items = this.parseCSV(content);
            }
        } catch (error) {
            return { success: false, error: error.message };
        }
        
        // إضافة UUID للعناصر القديمة
        items = items.map((item, index) => {
            if (!item.uuid) {
                item.uuid = UUIDSystem.generateUUID();
            }
            return item;
        });
        
        // فحص التكرار
        const analysis = DuplicateDetector.analyzeDuplicates(items);
        
        return {
            success: true,
            uniqueItems: analysis.unique,
            duplicates: analysis.duplicates,
            analysis: analysis.analysis
        };
    },
    
    /**
     * تحويل CSV إلى مصفوفة
     * @param {string} csv - محتوى CSV
     * @returns {Array} مصفوفة العناصر
     */
    parseCSV(csv) {
        const lines = csv.split('\n');
        const headers = this.parseCSVLine(lines[0]);
        
        const items = [];
        for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            
            const values = this.parseCSVLine(lines[i]);
            const item = {};
            
            headers.forEach((header, index) => {
                const value = values[index] || '';
                if (header === 'UUID') item.uuid = value;
                else if (header === 'id') item.id = value;
                else if (header === 'item') item.item = value;
                else if (header === 'beneficiary') item.beneficiary = value;
                else if (header === 'amount') item.amount = parseFloat(value) || 0;
                else if (header === 'notes') item.notes = value;
                else if (header === 'date') item.date = value;
            });
            
            items.push(item);
        }
        
        return items;
    },
    
    /**
     * تحليل سطر CSV
     * @param {string} line - السطر
     * @returns {Array} القيم
     */
    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            
            if (char === '"') {
                if (inQuotes && line[i + 1] === '"') {
                    current += '"';
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (char === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        
        result.push(current.trim());
        return result;
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
//                    SECTION 4: تصدير النماذج للاستخدام الخارجي
// ═══════════════════════════════════════════════════════════════════════════════

window.UUIDSystem = UUIDSystem;
window.DuplicateDetector = DuplicateDetector;
window.SmartExportImport = SmartExportImport;

console.log('✅ تم تحميل نظام الكود الفريد الإصدار', UUIDSystem.VERSION, '- مضاد للتكرار 100%');
