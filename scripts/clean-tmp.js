#!/usr/bin/env node

/**
 * 清理构建中间产物 tmp/
 * HtmlTemplatePlugin 在每次编译前会自动重新生成该目录，
 * 构建完成后无需保留。
 */

const fs = require('fs');
const path = require('path');

const tmpPath = path.resolve(__dirname, '..', 'tmp');

function removeDirectory(dir) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir);
    files.forEach(file => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        if (stat.isDirectory()) {
            removeDirectory(filePath);
        } else {
            fs.unlinkSync(filePath);
        }
    });
    fs.rmdirSync(dir);
}

removeDirectory(tmpPath);
console.log('🗑️  清理 tmp 构建中间产物完成');
