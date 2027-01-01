import test from 'node:test';
import assert from 'node:assert/strict';
import { validCategoryName, applyCategoryChange, categoryFor } from '../src/utils/categories.js';
import { migrateBudgetData } from '../src/utils/budgetData.js';

test('new and renamed categories reject duplicates and reserved names',()=>{
 const categories={Food:{},Transport:{}};
 for(const name of ['Food',' FOOD ','food','','  ','__proto__','income']) {
   assert.equal(validCategoryName(name,categories),false);
   assert.equal(validCategoryName(name,categories,'Transport'),false);
 }
 assert.equal(validCategoryName('Food',categories,'Food'),true);
 assert.throws(()=>applyCategoryChange({categories},{name:'Food',categories:{Food:{}}}));
});
test('category budgets merge once, preserve conflicts, and stay cleared',()=>{
 const data=migrateBudgetData({categories:{Food:{budget:50},Fuel:{budget:80}},limits:{Food:60}});
 assert.deepEqual(data.limits,{Food:60,Fuel:80});
 assert.deepEqual(data.legacyCategoryBudgets,{Food:50});
 assert.equal(data.categories.Food.budget,undefined);
 const cleared=applyCategoryChange(data,{editing:'Food',name:'Food',categories:data.categories,limit:0});
 assert.deepEqual(migrateBudgetData(cleared).limits,{Fuel:80});
});
test('category change updates dependent references and drops incompatible choices',()=>{
 const rows=[{category:'Food',subcategory:'Rice'}];
 const data={categories:{Food:{},Transport:{}},templates:rows,customMerchants:rows,items:rows};
 const renamed=applyCategoryChange(data,{categories:{Meals:{subcategories:['Rice']}},renamedCategory:{from:'Food',to:'Meals'}});
 assert.equal(renamed.customMerchants[0].category,'Meals');
 assert.equal(renamed.templates[0].subcategory,'Rice');
 const removed=applyCategoryChange(renamed,{deletedCategory:{from:'Meals',to:'Transport'}});
 assert.equal(removed.items[0].subcategory,null);
 assert.equal(removed.templates[0].category,'Transport');
 assert.equal(categoryFor(removed,'Food'),'Transport');
});
