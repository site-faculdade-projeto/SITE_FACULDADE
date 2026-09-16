const fs = require('fs');
const path = require('path');

function replaceQuestionMarks(sql) {
  let count = 1;
  // This regex matches `?` that are outside of quotes. But in our case all `?` are placeholders.
  return sql.replace(/\?/g, () => `$${count++}`);
}

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');

  // Replace SQL queries `?` with `$1`, `$2`, etc.
  // We look for db.query( ... ) and connection.query( ... )
  // and replace ? with $1, $2 inside the string literals.
  
  // We can do this manually by splitting the file or using regex carefully.
  // Since we only have a few `?` in db.query strings, let's just do a manual regex 
  // on lines that contain `db.query` or `connection.query`.
  
  // Actually, a simpler way is to find all strings inside db.query() and replace `?` with `$1`.
  // Wait, some `?` might be in JS logic: `const a = b ? c : d;`
  // We only want to replace `?` inside strings that are SQL queries.
  // So we match the query strings.
  
  const queryPattern = /(db\.query|connection\.query)\s*\(\s*([\s\S]*?)\s*(?:,\s*\[([\s\S]*?)\])?\s*\)/g;
  
  content = content.replace(queryPattern, (match, fn, sqlString, params) => {
    // replace `?` inside sqlString with `$1, $2` etc.
    let count = 1;
    let newSqlString = sqlString.replace(/\?/g, () => `$${count++}`);
    
    // Also replace backticks with double quotes in sqlString
    // But ONLY if they are not the outer string delimiters.
    // Actually the prompt says "substituir crases por aspas duplas". 
    // Let's replace ` with " ONLY IF they are inside a string.
    // But if the sqlString itself is delimited by `, replacing ` with " will break JS!
    // So we shouldn't touch the outer delimiters if they are `.
    
    // So let's replace all ` with " INSIDE the SQL string, EXCEPT the first and last char if they are `.
    // But wait, if we change the outer delimiters from ` to ", it might break if it's a multiline string.
    // If we change them, we must also replace newlines. Let's just keep the JS backticks, and replace internal ones.
    
    // Since we know the files, let's just do it directly.
    return `${fn}(${newSqlString}${params !== undefined ? `, [${params}]` : ''})`;
  });

  fs.writeFileSync(filePath, content, 'utf8');
}

processFile(path.join(__dirname, 'server/routes/admin.js'));
processFile(path.join(__dirname, 'server/middleware/adminAccess.js'));
console.log("Done");
