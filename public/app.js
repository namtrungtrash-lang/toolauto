document.addEventListener('DOMContentLoaded', () => {
    
    const API_URL = 'http://localhost:3000/api';
    
    // DOM Elements
    const accountSelect = document.getElementById('accountSelect');
    const addAccountForm = document.getElementById('addAccountForm');
    const btnAddAccount = document.getElementById('btnAddAccount');
    
    const btnStartRun = document.getElementById('btnStartRun');
    const btnStopRun = document.getElementById('btnStopRun');
    const postContent = document.getElementById('postContent');
    const logsTableBody = document.getElementById('logsTableBody');
    
    let isRunning = false;
    
    // Group Elements
    const groupList = document.getElementById('groupList');
    const btnAddGroup = document.getElementById('btnAddGroup');
    const newGroupId = document.getElementById('newGroupId');
    const newGroupName = document.getElementById('newGroupName');

    // 1. Fetch Accounts on Load
    const fetchAccounts = async () => {
        try {
            const res = await fetch(`${API_URL}/accounts`);
            const json = await res.json();
            
            if (json.success && json.data.length > 0) {
                accountSelect.innerHTML = ''; // clear default
                json.data.forEach(acc => {
                    const option = document.createElement('option');
                    option.value = acc.id;
                    option.textContent = `[${acc.status}] ${acc.name} (ID: ${acc.id})`;
                    if(acc.status === 'Die') option.disabled = true;
                    accountSelect.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Error fetching accounts:', error);
        }
    };

    // Fetch Groups on Load
    const fetchGroups = async () => {
        try {
            const res = await fetch(`${API_URL}/groups`);
            const json = await res.json();
            
            groupList.innerHTML = '';
            if (json.success && json.data.length > 0) {
                json.data.forEach((grp, index) => {
                    const id = `grp_${grp.id}`;
                    groupList.innerHTML += `
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <div class="form-check">
                                <input class="form-check-input group-checkbox" type="checkbox" value="${grp.id}" id="${id}">
                                <label class="form-check-label" for="${id}">
                                    ${grp.name} <span class="text-muted small">(${grp.id})</span>
                                </label>
                            </div>
                            <button class="btn btn-sm text-danger p-0 delete-group-btn" data-id="${grp.id}" title="Xóa nhóm">
                                <i class="bi bi-trash"></i>
                            </button>
                        </div>
                    `;
                });
            } else {
                groupList.innerHTML = '<div class="text-muted small text-center">Chưa có nhóm nào. Vui lòng thêm nhóm!</div>';
            }
        } catch (error) {
            groupList.innerHTML = '<div class="text-danger small text-center">Lỗi tải danh sách nhóm</div>';
        }
    };

    // 2. Add New Account
    addAccountForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('accountName').value;
        const cookie = document.getElementById('accountCookie').value;

        btnAddAccount.disabled = true;
        btnAddAccount.innerHTML = '<span class="spinner-border spinner-border-sm"></span>...';

        try {
            const res = await fetch(`${API_URL}/accounts`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, cookie })
            });
            const json = await res.json();
            
            if (json.success) {
                alert('Thêm tài khoản thành công!');
                document.getElementById('accountName').value = '';
                document.getElementById('accountCookie').value = '';
                await fetchAccounts();
            } else {
                alert(`Lỗi: ${json.message}`);
            }
        } catch (error) {
            alert('Lỗi kết nối Server');
        } finally {
            btnAddAccount.disabled = false;
            btnAddAccount.textContent = 'Thêm';
        }
    });

    // Add New Group
    btnAddGroup.addEventListener('click', async () => {
        const id = newGroupId.value.trim();
        const name = newGroupName.value.trim();

        if (!id || !name) return alert('Vui lòng nhập đủ ID và Tên nhóm!');

        btnAddGroup.disabled = true;
        btnAddGroup.textContent = '...';

        try {
            const res = await fetch(`${API_URL}/groups`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, name })
            });
            const json = await res.json();
            
            if (json.success) {
                newGroupId.value = '';
                newGroupName.value = '';
                await fetchGroups();
            } else {
                alert(`Lỗi: ${json.message}`);
            }
        } catch (error) {
            alert('Lỗi kết nối Server');
        } finally {
            btnAddGroup.disabled = false;
            btnAddGroup.textContent = 'Thêm Nhóm';
        }
    });

    // Delete Group
    groupList.addEventListener('click', async (e) => {
        const btn = e.target.closest('.delete-group-btn');
        if (btn) {
            const id = btn.dataset.id;
            if (confirm(`Bạn có chắc muốn xóa nhóm có ID: ${id} không?`)) {
                try {
                    const res = await fetch(`${API_URL}/groups/${id}`, { method: 'DELETE' });
                    const json = await res.json();
                    if (json.success) {
                        await fetchGroups();
                    } else {
                        alert('Lỗi xóa nhóm: ' + json.message);
                    }
                } catch(error) {
                    alert('Lỗi kết nối Server khi xóa nhóm');
                }
            }
        }
    });

    // Delete Account
    const btnDeleteAccount = document.getElementById('btnDeleteAccount');
    btnDeleteAccount.addEventListener('click', async () => {
        const accountId = accountSelect.value;
        if (!accountId) return alert('Vui lòng chọn tài khoản cần xóa!');
        
        if (confirm('Bạn có chắc chắn muốn xóa tài khoản đang chọn ra khỏi hệ thống?')) {
            try {
                const res = await fetch(`${API_URL}/accounts/${accountId}`, { method: 'DELETE' });
                const json = await res.json();
                if (json.success) {
                    alert('Đã xóa tài khoản thành công!');
                    await fetchAccounts();
                } else {
                    alert('Lỗi xóa tài khoản: ' + json.message);
                }
            } catch(error) {
                alert('Lỗi kết nối Server khi xóa tài khoản');
            }
        }
    });

    // 3. Xử lý Logic Auto Run
    btnStopRun.addEventListener('click', () => {
        if (isRunning) {
            isRunning = false;
            btnStopRun.disabled = true;
            btnStopRun.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Đang dừng...';
        }
    });

    btnStartRun.addEventListener('click', async () => {
        const accountId = accountSelect.value;
        const content = postContent.value.trim();
        
        // Lấy tất cả các checkbox group được tick
        const checkedGroups = Array.from(document.querySelectorAll('.group-checkbox:checked')).map(cb => cb.value);

        if (!accountId) return alert('Vui lòng chọn tài khoản (Cookie) để chạy!');
        if (!content) return alert('Vui lòng nhập nội dung bài viết!');
        if (checkedGroups.length === 0) return alert('Vui lòng tick chọn ít nhất 1 Group để đăng!');

        // Disabled button, enable stop button
        isRunning = true;
        btnStartRun.disabled = true;
        btnStartRun.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span> ĐANG CHẠY AUTO...';
        
        btnStopRun.classList.remove('d-none');
        btnStopRun.disabled = false;
        btnStopRun.innerHTML = '<i class="bi bi-stop-circle me-1"></i>DỪNG';

        // Clear logs table
        logsTableBody.innerHTML = '';

        // Tạo hàm chạy tuần tự (Queue) từng Group để không bị xung đột Playwright / bị khoá
        for (let i = 0; i < checkedGroups.length; i++) {
            if (!isRunning) {
                logsTableBody.innerHTML += `
                    <tr>
                        <td colspan="2" class="text-center text-danger small py-3"><i class="bi bi-x-circle me-1"></i> Đã dừng tiến trình theo yêu cầu!</td>
                    </tr>
                `;
                break;
            }

            const groupId = checkedGroups[i];
            
            // Add Row log: "Đang chạy"
            const rowId = `log-row-${groupId}`;
            logsTableBody.innerHTML += `
                <tr id="${rowId}">
                    <td class="ps-3 font-monospace">${groupId}</td>
                    <td><span class="badge bg-warning text-dark badge-spin"><i class="bi bi-hourglass-split me-1"></i> Đang xử lý... (Vui lòng đợi 15-30s)</span></td>
                </tr>
            `;

            try {
                // Gọi API backend. Ở backend đang dùng await Playwright, request này sẽ pending khá lâu.
                const res = await fetch(`${API_URL}/posts`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        AccountId: accountId,
                        GroupId: groupId,
                        content: content
                    })
                });
                
                const json = await res.json();
                const logRow = document.getElementById(rowId);
                
                if (json.success) {
                    const linkHtml = json.postLink ? `<a href="${json.postLink}" target="_blank" class="ms-2 small text-info text-decoration-none"><i class="bi bi-box-arrow-up-right"></i> Xem bài</a>` : '';
                    logRow.innerHTML = `
                        <td class="ps-3 font-monospace">${groupId}</td>
                        <td>
                            <span class="badge bg-success"><i class="bi bi-check-circle me-1"></i> Thành công</span>
                            ${linkHtml}
                        </td>
                    `;
                } else {
                    logRow.innerHTML = `
                        <td class="ps-3 font-monospace">${groupId}</td>
                        <td><span class="badge bg-danger"><i class="bi bi-exclamation-triangle me-1"></i> Lỗi: ${json.message}</span></td>
                    `;
                    // Nếu lỗi do Cookie chết, nên dừng luồng chạy
                    if (json.message.includes('Cookie đã chết')) {
                        alert('Tiến trình bị dừng do Cookie đã chết!');
                        break;
                    }
                }

            } catch (error) {
                const logRow = document.getElementById(rowId);
                logRow.innerHTML = `
                    <td class="ps-3 font-monospace">${groupId}</td>
                    <td><span class="badge bg-danger"><i class="bi bi-wifi-off me-1"></i> Lỗi mạng / Timeout</span></td>
                `;
            }
            
            // Delay 1 khoảng ngắn giữa 2 nhóm liên tiếp
            if(i < checkedGroups.length - 1) {
                await new Promise(r => setTimeout(r, 2000));
            }
        }

        // Restore button
        isRunning = false;
        btnStartRun.disabled = false;
        btnStartRun.innerHTML = '<i class="bi bi-rocket-takeoff me-2"></i>BẮT ĐẦU CHẠY AUTO';
        
        btnStopRun.classList.add('d-none');
        btnStopRun.disabled = false;
        
        alert('Tiến trình Auto đăng bài đã kết thúc!');
        fetchAccounts(); // Cập nhật lại list nhỡ có account bị Die
    });

    // Init
    fetchAccounts();
    fetchGroups();
});
