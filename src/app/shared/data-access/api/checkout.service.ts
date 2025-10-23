import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable, catchError, throwError, map } from 'rxjs';
import { ApiResponse } from '../interface/response.type';
import { environment } from '../../../../environments/environment';
import { REQUIRE_AUTH } from '../../utils/interceptor/interceptors';
