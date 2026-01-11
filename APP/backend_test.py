#!/usr/bin/env python3
"""
Backend API Testing for Task Scheduler App
Tests all FastAPI endpoints with comprehensive scenarios
"""

import requests
import json
from datetime import datetime, timedelta
import sys
import os

# Get backend URL from frontend .env file
def get_backend_url():
    try:
        with open('/app/frontend/.env', 'r') as f:
            for line in f:
                if line.startswith('EXPO_PUBLIC_BACKEND_URL='):
                    base_url = line.split('=')[1].strip().strip('"')
                    return f"{base_url}/api"
        return "http://localhost:8001/api"  # fallback
    except:
        return "http://localhost:8001/api"  # fallback

BASE_URL = get_backend_url()
print(f"Testing backend at: {BASE_URL}")

class TaskSchedulerTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.created_task_ids = []
        self.test_results = {
            'passed': 0,
            'failed': 0,
            'errors': []
        }

    def log_result(self, test_name, success, message=""):
        if success:
            self.test_results['passed'] += 1
            print(f"✅ {test_name}: PASSED")
        else:
            self.test_results['failed'] += 1
            self.test_results['errors'].append(f"{test_name}: {message}")
            print(f"❌ {test_name}: FAILED - {message}")

    def test_health_check(self):
        """Test GET /api/ - Health check"""
        try:
            response = requests.get(f"{self.base_url}/")
            if response.status_code == 200:
                data = response.json()
                if data.get("message") == "Task Scheduler API":
                    self.log_result("Health Check", True)
                    return True
                else:
                    self.log_result("Health Check", False, f"Unexpected response: {data}")
            else:
                self.log_result("Health Check", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Health Check", False, f"Exception: {str(e)}")
        return False

    def test_create_task(self, task_data, test_name="Create Task"):
        """Test POST /api/tasks - Create new task"""
        try:
            response = requests.post(f"{self.base_url}/tasks", json=task_data)
            if response.status_code == 200:
                data = response.json()
                required_fields = ['id', 'title', 'description', 'datetime', 'recurring', 'completed', 'enabled', 'created_at']
                
                # Check all required fields are present
                missing_fields = [field for field in required_fields if field not in data]
                if missing_fields:
                    self.log_result(test_name, False, f"Missing fields: {missing_fields}")
                    return None
                
                # Verify data matches input
                if data['title'] != task_data['title']:
                    self.log_result(test_name, False, f"Title mismatch: expected {task_data['title']}, got {data['title']}")
                    return None
                
                if data['recurring'] != task_data['recurring']:
                    self.log_result(test_name, False, f"Recurring mismatch: expected {task_data['recurring']}, got {data['recurring']}")
                    return None
                
                self.created_task_ids.append(data['id'])
                self.log_result(test_name, True)
                return data
            else:
                self.log_result(test_name, False, f"Status code: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result(test_name, False, f"Exception: {str(e)}")
        return None

    def test_get_all_tasks(self):
        """Test GET /api/tasks - Get all tasks"""
        try:
            response = requests.get(f"{self.base_url}/tasks")
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("Get All Tasks", True)
                    return data
                else:
                    self.log_result("Get All Tasks", False, f"Expected list, got {type(data)}")
            else:
                self.log_result("Get All Tasks", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Get All Tasks", False, f"Exception: {str(e)}")
        return None

    def test_get_single_task(self, task_id):
        """Test GET /api/tasks/{task_id} - Get single task"""
        try:
            response = requests.get(f"{self.base_url}/tasks/{task_id}")
            if response.status_code == 200:
                data = response.json()
                if data.get('id') == task_id:
                    self.log_result("Get Single Task", True)
                    return data
                else:
                    self.log_result("Get Single Task", False, f"ID mismatch: expected {task_id}, got {data.get('id')}")
            else:
                self.log_result("Get Single Task", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Get Single Task", False, f"Exception: {str(e)}")
        return None

    def test_update_task(self, task_id, update_data):
        """Test PUT /api/tasks/{task_id} - Update task"""
        try:
            response = requests.put(f"{self.base_url}/tasks/{task_id}", json=update_data)
            if response.status_code == 200:
                data = response.json()
                # Verify updates were applied
                for key, value in update_data.items():
                    if data.get(key) != value:
                        self.log_result("Update Task", False, f"Update failed for {key}: expected {value}, got {data.get(key)}")
                        return None
                self.log_result("Update Task", True)
                return data
            else:
                self.log_result("Update Task", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Update Task", False, f"Exception: {str(e)}")
        return None

    def test_toggle_complete(self, task_id, expected_state):
        """Test PATCH /api/tasks/{task_id}/toggle-complete"""
        try:
            response = requests.patch(f"{self.base_url}/tasks/{task_id}/toggle-complete")
            if response.status_code == 200:
                data = response.json()
                if data.get('completed') == expected_state:
                    self.log_result("Toggle Complete", True)
                    return data
                else:
                    self.log_result("Toggle Complete", False, f"Expected completed={expected_state}, got {data.get('completed')}")
            else:
                self.log_result("Toggle Complete", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Toggle Complete", False, f"Exception: {str(e)}")
        return None

    def test_toggle_enabled(self, task_id, expected_state):
        """Test PATCH /api/tasks/{task_id}/toggle-enabled"""
        try:
            response = requests.patch(f"{self.base_url}/tasks/{task_id}/toggle-enabled")
            if response.status_code == 200:
                data = response.json()
                if data.get('enabled') == expected_state:
                    self.log_result("Toggle Enabled", True)
                    return data
                else:
                    self.log_result("Toggle Enabled", False, f"Expected enabled={expected_state}, got {data.get('enabled')}")
            else:
                self.log_result("Toggle Enabled", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Toggle Enabled", False, f"Exception: {str(e)}")
        return None

    def test_delete_task(self, task_id):
        """Test DELETE /api/tasks/{task_id} - Delete task"""
        try:
            response = requests.delete(f"{self.base_url}/tasks/{task_id}")
            if response.status_code == 200:
                data = response.json()
                if "deleted successfully" in data.get("message", "").lower():
                    self.log_result("Delete Task", True)
                    return True
                else:
                    self.log_result("Delete Task", False, f"Unexpected response: {data}")
            else:
                self.log_result("Delete Task", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Delete Task", False, f"Exception: {str(e)}")
        return False

    def test_edge_cases(self):
        """Test edge cases and error scenarios"""
        print("\n=== Testing Edge Cases ===")
        
        # Test invalid task ID
        try:
            response = requests.get(f"{self.base_url}/tasks/invalid_id")
            if response.status_code == 400:
                self.log_result("Invalid Task ID", True)
            else:
                self.log_result("Invalid Task ID", False, f"Expected 400, got {response.status_code}")
        except Exception as e:
            self.log_result("Invalid Task ID", False, f"Exception: {str(e)}")

        # Test empty title
        empty_title_task = {
            "title": "",
            "datetime": datetime.now().isoformat(),
            "recurring": "none"
        }
        result = self.test_create_task(empty_title_task, "Empty Title Task")
        if result:
            self.created_task_ids.append(result['id'])

        # Test malformed datetime
        bad_datetime_task = {
            "title": "Bad DateTime Task",
            "datetime": "not-a-datetime",
            "recurring": "none"
        }
        try:
            response = requests.post(f"{self.base_url}/tasks", json=bad_datetime_task)
            # This might succeed or fail depending on validation - just log the result
            if response.status_code in [200, 400, 422]:
                self.log_result("Malformed DateTime Handling", True, f"Handled with status {response.status_code}")
            else:
                self.log_result("Malformed DateTime Handling", False, f"Unexpected status {response.status_code}")
        except Exception as e:
            self.log_result("Malformed DateTime Handling", False, f"Exception: {str(e)}")

    def run_comprehensive_tests(self):
        """Run all comprehensive tests"""
        print("=== Starting Task Scheduler API Tests ===\n")
        
        # 1. Health Check
        if not self.test_health_check():
            print("❌ Health check failed - aborting tests")
            return self.test_results
        
        # 2. Create tasks with different recurring types
        print("\n=== Testing Task Creation ===")
        
        # Future task - none recurring
        future_task = {
            "title": "Future Meeting",
            "description": "Important client meeting",
            "datetime": (datetime.now() + timedelta(days=1)).isoformat(),
            "recurring": "none",
            "completed": False,
            "enabled": True
        }
        task1 = self.test_create_task(future_task, "Create Future Task (none)")
        
        # Past task - daily recurring
        past_task = {
            "title": "Daily Standup",
            "description": "Team standup meeting",
            "datetime": (datetime.now() - timedelta(days=1)).isoformat(),
            "recurring": "daily",
            "completed": True,
            "enabled": True
        }
        task2 = self.test_create_task(past_task, "Create Past Task (daily)")
        
        # Weekly recurring task
        weekly_task = {
            "title": "Weekly Review",
            "datetime": datetime.now().isoformat(),
            "recurring": "weekly"
        }
        task3 = self.test_create_task(weekly_task, "Create Weekly Task")
        
        # Monthly recurring task
        monthly_task = {
            "title": "Monthly Report",
            "datetime": datetime.now().isoformat(),
            "recurring": "monthly"
        }
        task4 = self.test_create_task(monthly_task, "Create Monthly Task")
        
        # 3. Test getting all tasks
        print("\n=== Testing Task Retrieval ===")
        all_tasks = self.test_get_all_tasks()
        
        # 4. Test getting single tasks
        if task1:
            self.test_get_single_task(task1['id'])
        
        # 5. Test task updates
        print("\n=== Testing Task Updates ===")
        if task1:
            update_data = {
                "title": "Updated Future Meeting",
                "description": "Updated description",
                "completed": True
            }
            self.test_update_task(task1['id'], update_data)
        
        # 6. Test toggle operations
        print("\n=== Testing Toggle Operations ===")
        if task2:
            # Toggle completion (should go from True to False)
            self.test_toggle_complete(task2['id'], False)
            # Toggle back (should go from False to True)
            self.test_toggle_complete(task2['id'], True)
            
            # Toggle enabled (should go from True to False)
            self.test_toggle_enabled(task2['id'], False)
            # Toggle back (should go from False to True)
            self.test_toggle_enabled(task2['id'], True)
        
        # 7. Test edge cases
        self.test_edge_cases()
        
        # 8. Test deletion (clean up created tasks)
        print("\n=== Testing Task Deletion ===")
        for task_id in self.created_task_ids[:2]:  # Delete first 2 tasks
            self.test_delete_task(task_id)
        
        # 9. Verify deletion worked
        if self.created_task_ids:
            deleted_id = self.created_task_ids[0]
            try:
                response = requests.get(f"{self.base_url}/tasks/{deleted_id}")
                if response.status_code == 404:
                    self.log_result("Verify Deletion", True)
                else:
                    self.log_result("Verify Deletion", False, f"Deleted task still accessible: {response.status_code}")
            except Exception as e:
                self.log_result("Verify Deletion", False, f"Exception: {str(e)}")
        
        return self.test_results

    def print_summary(self):
        """Print test summary"""
        print(f"\n=== TEST SUMMARY ===")
        print(f"✅ Passed: {self.test_results['passed']}")
        print(f"❌ Failed: {self.test_results['failed']}")
        print(f"Total Tests: {self.test_results['passed'] + self.test_results['failed']}")
        
        if self.test_results['errors']:
            print(f"\n=== FAILED TESTS ===")
            for error in self.test_results['errors']:
                print(f"❌ {error}")
        
        success_rate = (self.test_results['passed'] / (self.test_results['passed'] + self.test_results['failed'])) * 100 if (self.test_results['passed'] + self.test_results['failed']) > 0 else 0
        print(f"\nSuccess Rate: {success_rate:.1f}%")

def main():
    tester = TaskSchedulerTester()
    results = tester.run_comprehensive_tests()
    tester.print_summary()
    
    # Return exit code based on results
    if results['failed'] > 0:
        sys.exit(1)
    else:
        sys.exit(0)

if __name__ == "__main__":
    main()